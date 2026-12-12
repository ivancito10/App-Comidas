import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../../../core/api/axios.client';
import { socketService } from '../../../core/socket/socket.service';
import { MetodoPago, Pedido, Plato } from '../../../types/pedido.types';
import { CobrarModal } from '../../../components/CobrarModal';
import {
  calculatePedidoBreakdown,
  OrderBreakdown,
} from '../../../utils/pricing';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

const QR_YAPE_IMAGE = require('../../../../assets/qr-yape.png');

type CajaFilter =
  | { kind: 'TODOS' }
  | { kind: 'MESA' }
  | { kind: 'LLEVAR' }
  | { kind: 'MESA_LLEVAR' }
  | { kind: 'VENDEDOR'; nombre: string };

type DatePreset = 'HOY' | 'AYER' | 'MES' | 'RANGO';

function getTicketOrder(pedido: Pedido): number {
  const digits = (pedido.ticketNumero ?? '').replace(/\D+/g, '');
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const CajaScreen: React.FC<{
  usuarioId?: string;
  aislarUsuario?: boolean;
  usuarioNombre?: string;
  puedeRecogerPlatos?: boolean;
  onEditPedido?: (pedido: Pedido) => void;
}> = ({
  usuarioId,
  aislarUsuario = false,
  usuarioNombre = '',
  puedeRecogerPlatos = false,
  onEditPedido,
}) => {
  const [pedidosHoy, setPedidosHoy] = useState<Pedido[]>([]);
  const [catalogo, setCatalogo] = useState<Plato[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPedido, setSelectedPedido] = useState<{
    pedido: Pedido;
    breakdown: OrderBreakdown;
  } | null>(null);
  const [filter, setFilter] = useState<CajaFilter>({ kind: 'TODOS' });
  const [paymentFilter, setPaymentFilter] = useState<'TODOS' | MetodoPago>('TODOS');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [datePreset, setDatePreset] = useState<DatePreset>('HOY');
  const [desdeInput, setDesdeInput] = useState(() => toYmd(new Date()));
  const [hastaInput, setHastaInput] = useState(() => toYmd(new Date()));
  const { width } = useWindowDimensions();
  const isWide = width >= 1200;
  const isTablet = width >= 768;

  const matchesUsuario = useCallback(
    (p: Pedido) => {
      if (!aislarUsuario) return true;
      if (usuarioId && !usuarioId.startsWith('local-') && p.usuarioId) {
        return p.usuarioId === usuarioId;
      }
      return Boolean(usuarioNombre && p.vendedorNombre === usuarioNombre);
    },
    [aislarUsuario, usuarioId, usuarioNombre],
  );

  const fetchHoy = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      const now = new Date();
      if (datePreset === 'HOY') {
        const ymd = toYmd(now);
        params.desde = ymd;
        params.hasta = ymd;
      } else if (datePreset === 'AYER') {
        const ayer = new Date(now);
        ayer.setDate(ayer.getDate() - 1);
        const ymd = toYmd(ayer);
        params.desde = ymd;
        params.hasta = ymd;
      } else if (datePreset === 'MES') {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        params.desde = toYmd(firstDay);
        params.hasta = toYmd(now);
      } else if (datePreset === 'RANGO') {
        if (desdeInput.trim()) params.desde = desdeInput.trim();
        if (hastaInput.trim()) params.hasta = hastaInput.trim();
      }

      const [pedidosRes, menuRes] = await Promise.all([
        apiClient.get<Pedido[]>('/pedidos/hoy', { params }),
        apiClient.get<Plato[]>('/menu/catalogo').catch(() => ({ data: [] as Plato[] })),
      ]);
      setPedidosHoy(pedidosRes.data.filter(matchesUsuario));
      if (Array.isArray(menuRes.data) && menuRes.data.length > 0) {
        setCatalogo(menuRes.data);
      }
    } catch {
      Alert.alert('Error', 'No se pudo cargar el resumen de caja.');
    } finally {
      setLoading(false);
    }
  }, [datePreset, desdeInput, hastaInput, matchesUsuario]);

  useEffect(() => {
    fetchHoy();
  }, [fetchHoy]);

  useEffect(() => {
    const unsubNuevo = socketService.onNuevoPedido((pedido) => {
      if (datePreset !== 'HOY' || !matchesUsuario(pedido)) return;
      setPedidosHoy((prev) =>
        prev.some((item) => item.id === pedido.id) ? prev : [pedido, ...prev],
      );
    });
    const unsubActualizado = socketService.onPedidoActualizado((pedido) => {
      if (pedido.estado === 'CANCELADO') {
        setPedidosHoy((prev) => prev.filter((item) => item.id !== pedido.id));
        return;
      }
      if (!matchesUsuario(pedido)) return;
      setPedidosHoy((prev) =>
        prev.some((item) => item.id === pedido.id)
          ? prev.map((item) => (item.id === pedido.id ? pedido : item))
          : [pedido, ...prev],
      );
    });
    return () => {
      unsubNuevo();
      unsubActualizado();
    };
  }, [datePreset, matchesUsuario]);

  const vendedores = useMemo(() => {
    const names = new Set<string>();
    for (const p of pedidosHoy) {
      if (p.vendedorNombre) names.add(p.vendedorNombre);
    }
    return Array.from(names);
  }, [pedidosHoy]);

  const filteredPedidos = useMemo(() => {
    const list = pedidosHoy.filter((p) => {
      if (filter.kind === 'MESA' && p.modalidad !== 'MESA') return false;
      if (filter.kind === 'LLEVAR' && p.modalidad !== 'LLEVAR') return false;
      if (
        filter.kind === 'MESA_LLEVAR' &&
        p.modalidad !== 'MESA' &&
        p.modalidad !== 'LLEVAR'
      ) {
        return false;
      }
      if (filter.kind === 'VENDEDOR' && p.vendedorNombre !== filter.nombre) {
        return false;
      }
      if (paymentFilter === 'EFECTIVO') {
        if (!p.pagado || (p.metodoPago ?? 'EFECTIVO') !== 'EFECTIVO') return false;
      } else if (paymentFilter === 'QR') {
        if (!p.pagado || p.metodoPago !== 'QR') return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ticketDiff = getTicketOrder(a) - getTicketOrder(b);
      if (ticketDiff !== 0) return ticketDiff;
      return new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime();
    });
  }, [pedidosHoy, filter, paymentFilter]);

  const pedidoRows = useMemo(() => {
    return filteredPedidos.map((p) => {
      const breakdown = calculatePedidoBreakdown(p, catalogo);
      const savedMonto = Number(p.totalFinal ?? p.totalCalculado ?? 0);
      const monto = savedMonto > 0 ? savedMonto : breakdown.total;
      return { pedido: p, breakdown, monto };
    });
  }, [filteredPedidos, catalogo]);

  const stats = useMemo(() => {
    let totalVendido = 0;
    let totalCobrado = 0;
    let totalEfectivo = 0;
    let totalQr = 0;
    let totalPorCobrar = 0;
    let totalPlatos = 0;
    const platosMap: Record<string, number> = {};

    for (const { pedido: p, monto } of pedidoRows) {
      totalVendido += monto;
      if (p.pagado) {
        totalCobrado += monto;
        if (p.metodoPago === 'QR') totalQr += monto;
        else totalEfectivo += monto;
      } else {
        totalPorCobrar += monto;
      }

      for (const it of p.items) {
        if (it.sopaNombre) {
          totalPlatos += it.cantidad;
          platosMap[it.sopaNombre] = (platosMap[it.sopaNombre] ?? 0) + it.cantidad;
        }
        if (it.segundoNombre) {
          totalPlatos += it.cantidad;
          platosMap[it.segundoNombre] =
            (platosMap[it.segundoNombre] ?? 0) + it.cantidad;
        }
      }
    }

    const platosList = Object.entries(platosMap).sort((a, b) => b[1] - a[1]);
    return {
      totalVendido,
      totalCobrado,
      totalEfectivo,
      totalQr,
      totalPorCobrar,
      totalPlatos,
      platosList,
    };
  }, [pedidoRows]);

  const handleConfirmCobro = async (payment: {
    totalFinal: number;
    montoPagado: number | null;
    cambio: number | null;
    metodoPago: MetodoPago;
  }) => {
    if (!selectedPedido) return;
    try {
      const { data } = await apiClient.patch<Pedido>(
        `/pedidos/${selectedPedido.pedido.id}/cobrar`,
        payment,
      );
      setPedidosHoy((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      setSelectedPedido(null);
    } catch {
      Alert.alert('Error', 'No se pudo registrar el cobro.');
    }
  };

  const handleRecogerPlatos = async (pedido: Pedido) => {
    try {
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${pedido.id}/recoger-platos`, { usuario: usuarioNombre });
      setPedidosHoy((prev) => prev.map((p) => p.id === data.id ? data : p));
    } catch {
      Alert.alert('Error', 'No se pudo registrar el recojo de platos.');
    }
  };

  const periodLabel =
    datePreset === 'HOY'
      ? 'HOY'
      : datePreset === 'AYER'
        ? 'AYER'
        : datePreset === 'MES'
          ? 'ESTE MES'
          : 'RANGO';

  const filterTitle =
    filter.kind === 'TODOS'
      ? `TOTAL VENDIDO ${periodLabel}`
      : filter.kind === 'MESA'
        ? `TOTAL MESA (${periodLabel})`
        : filter.kind === 'LLEVAR'
          ? `TOTAL PARA LLEVAR (${periodLabel})`
          : filter.kind === 'MESA_LLEVAR'
            ? `TOTAL MESA + LLEVAR (${periodLabel})`
            : `TOTAL ${filter.nombre.toUpperCase()} (${periodLabel})`;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={fetchHoy}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Filtro de fecha: Hoy | Ayer | Este mes | Rango */}
      <View style={styles.dateBar}>
        {(
          [
            { key: 'HOY', label: 'Hoy' },
            { key: 'AYER', label: 'Ayer' },
            { key: 'MES', label: 'Este mes' },
            { key: 'RANGO', label: 'Rango' },
          ] as Array<{ key: DatePreset; label: string }>
        ).map((item) => {
          const active = datePreset === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.dateTab, active && styles.dateTabActive]}
              onPress={() => setDatePreset(item.key)}
            >
              <Text
                style={[styles.dateTabText, active && styles.dateTabTextActive]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {datePreset === 'RANGO' && (
        <View style={styles.rangeRow}>
          <View style={styles.rangeField}>
            <Text style={styles.rangeLabel}>Desde</Text>
            <TextInput
              style={styles.rangeInput}
              value={desdeInput}
              onChangeText={setDesdeInput}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={styles.rangeField}>
            <Text style={styles.rangeLabel}>Hasta</Text>
            <TextInput
              style={styles.rangeInput}
              value={hastaInput}
              onChangeText={setHastaInput}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <TouchableOpacity style={styles.rangeBtn} onPress={fetchHoy}>
            <Ionicons name="search" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Filtros: Todos | Mesa | Para llevar | Personas (Feria) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        <TouchableOpacity
          style={[
            styles.filterChip,
            filter.kind === 'TODOS' && styles.filterChipActive,
          ]}
          onPress={() => setFilter({ kind: 'TODOS' })}
        >
          <Text
            style={[
              styles.filterChipText,
              filter.kind === 'TODOS' && styles.filterChipTextActive,
            ]}
          >
            Todos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            filter.kind === 'MESA' && {
              backgroundColor: COLORS.info,
              borderColor: COLORS.info,
            },
          ]}
          onPress={() => setFilter({ kind: 'MESA' })}
        >
          <Ionicons
            name="restaurant-outline"
            size={13}
            color={filter.kind === 'MESA' ? '#FFFFFF' : COLORS.info}
          />
          <Text
            style={[
              styles.filterChipText,
              filter.kind === 'MESA' && styles.filterChipTextActive,
            ]}
          >
            Mesa
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            filter.kind === 'LLEVAR' && styles.filterChipActive,
          ]}
          onPress={() => setFilter({ kind: 'LLEVAR' })}
        >
          <Ionicons
            name="bag-handle-outline"
            size={13}
            color={filter.kind === 'LLEVAR' ? '#FFFFFF' : COLORS.primary}
          />
          <Text
            style={[
              styles.filterChipText,
              filter.kind === 'LLEVAR' && styles.filterChipTextActive,
            ]}
          >
            Para llevar
          </Text>
        </TouchableOpacity>

        {!aislarUsuario && (
          <TouchableOpacity
            style={[
              styles.filterChip,
              filter.kind === 'MESA_LLEVAR' && {
                backgroundColor: COLORS.text,
                borderColor: COLORS.text,
              },
            ]}
            onPress={() => setFilter({ kind: 'MESA_LLEVAR' })}
          >
            <Ionicons
              name="layers-outline"
              size={13}
              color={filter.kind === 'MESA_LLEVAR' ? '#FFFFFF' : COLORS.text}
            />
            <Text
              style={[
                styles.filterChipText,
                filter.kind === 'MESA_LLEVAR' && styles.filterChipTextActive,
              ]}
            >
              Mesa + Llevar
            </Text>
          </TouchableOpacity>
        )}

        {vendedores.map((nombre) => {
          const active =
            filter.kind === 'VENDEDOR' && filter.nombre === nombre;
          return (
            <TouchableOpacity
              key={nombre}
              style={[
                styles.filterChip,
                active && {
                  backgroundColor: COLORS.success,
                  borderColor: COLORS.success,
                },
              ]}
              onPress={() => setFilter({ kind: 'VENDEDOR', nombre })}
            >
              <Ionicons
                name="person-outline"
                size={13}
                color={active ? '#FFFFFF' : COLORS.success}
              />
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Filtro por método de pago: Todos | Efectivo | QR */}
      <View style={styles.paymentFilterRow}>
        {(
          [
            { key: 'TODOS', label: 'Todos los pagos', icon: 'wallet-outline' },
            { key: 'EFECTIVO', label: 'Efectivo', icon: 'cash-outline' },
            { key: 'QR', label: 'QR', icon: 'qr-code-outline' },
          ] as Array<{
            key: 'TODOS' | MetodoPago;
            label: string;
            icon: keyof typeof Ionicons.glyphMap;
          }>
        ).map((pm) => {
          const active = paymentFilter === pm.key;
          return (
            <TouchableOpacity
              key={pm.key}
              style={[
                styles.filterChip,
                active && {
                  backgroundColor: pm.key === 'QR' ? '#4338CA' : COLORS.text,
                  borderColor: pm.key === 'QR' ? '#4338CA' : COLORS.text,
                },
              ]}
              onPress={() => setPaymentFilter(pm.key)}
            >
              <Ionicons
                name={pm.icon}
                size={13}
                color={active ? '#FFFFFF' : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {pm.label}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' },
          ]}
          onPress={() => setQrModalOpen(true)}
        >
          <Ionicons name="qr-code" size={14} color="#4338CA" />
          <Text style={[styles.filterChipText, { color: '#4338CA' }]}>
            Ver QR Yape
          </Text>
        </TouchableOpacity>
      </View>

      {/* KPIs principales */}
      <View style={styles.heroSummary}>
        <View style={styles.heroLeft}>
          <Text style={styles.heroLabel}>{filterTitle}</Text>
          <Text style={styles.heroTotal}>{stats.totalVendido} Bs</Text>
          <Text style={styles.heroSub}>
            {filteredPedidos.length} pedidos • {stats.totalPlatos} platos servidos
          </Text>
        </View>
        <View style={styles.heroIcon}>
          <Ionicons name="wallet" size={32} color={COLORS.primary} />
        </View>
      </View>

      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: COLORS.successSoft }]}>
          <Text style={[styles.kpiLabel, { color: COLORS.success }]}>Cobrado</Text>
          <Text style={[styles.kpiVal, { color: COLORS.success }]}>
            {stats.totalCobrado} Bs
          </Text>
          <Text style={styles.kpiSplitText}>
            Efectivo: {stats.totalEfectivo} Bs • QR: {stats.totalQr} Bs
          </Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: COLORS.warningSoft }]}>
          <Text style={[styles.kpiLabel, { color: COLORS.warning }]}>
            Por cobrar
          </Text>
          <Text style={[styles.kpiVal, { color: COLORS.warning }]}>
            {stats.totalPorCobrar} Bs
          </Text>
        </View>
      </View>

      {/* Cantidad vendida por plato */}
      {stats.platosList.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cantidad vendida por plato</Text>
          <View style={styles.platosGrid}>
            {stats.platosList.map(([nombre, qty]) => (
              <View key={nombre} style={styles.platoPill}>
                <Text style={styles.platoQty}>{qty}x</Text>
                <Text style={styles.platoNombre}>{nombre}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Lista de pedidos filtrados */}
      <Text style={styles.sectionTitle}>
        Pedidos ({filteredPedidos.length})
      </Text>

      <View style={isTablet ? styles.ordersGrid : styles.ordersList}>
        {pedidoRows.map(({ pedido: p, breakdown, monto }) => (
          <View
            key={p.id}
            style={[
              styles.orderCard,
              isWide
                ? styles.orderCardWide
                : isTablet
                  ? styles.orderCardTablet
                  : undefined,
            ]}
          >
            <View style={styles.orderTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderRef}>
                  {p.ticketNumero ? `Ticket ${p.ticketNumero}` : ''}
                  {p.ticketNumero && p.referencia ? ' • ' : ''}
                  {p.referencia || (!p.ticketNumero ? p.modalidad : '')}
                  {p.vendedorNombre ? ` • ${p.vendedorNombre}` : ''}
                </Text>
                <Text style={styles.orderMeta}>
                  {p.modalidad} •{' '}
                  {new Date(p.creadoEn).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.orderMonto}>{monto} Bs</Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: p.pagado
                        ? COLORS.successSoft
                        : COLORS.warningSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: p.pagado ? COLORS.success : COLORS.warning },
                    ]}
                  >
                    {p.pagado
                      ? `Pagado • ${p.metodoPago === 'QR' ? 'QR' : 'Efectivo'}`
                      : 'Por cobrar'}
                  </Text>
                </View>
                {p.modalidad === 'FERIA' && <View style={[styles.statusPill, { marginTop: 5, backgroundColor: p.platosRecogidos ? COLORS.successSoft : COLORS.warningSoft }]}>
                  <Text style={[styles.statusText, { color: p.platosRecogidos ? COLORS.success : COLORS.warning }]}>
                    {p.platosRecogidos ? `Platos recogidos por ${p.recogidoPor || 'usuario'}` : 'Platos sin recoger'}
                  </Text>
                </View>}
              </View>
            </View>

            {/* Desglose compacto */}
            {breakdown.items.length > 0 && (
              <View style={styles.orderBreakdown}>
                {breakdown.items.map((line, idx) => (
                  <View key={`${line.descripcion}-${idx}`} style={styles.orderLineRow}>
                    <Text style={styles.orderLineText} numberOfLines={1}>
                      {line.cantidad}x {line.descripcion}
                    </Text>
                    <Text style={styles.orderLinePrice}>{line.subtotal} Bs</Text>
                  </View>
                ))}
              </View>
            )}

            {p.pagado && p.cambio !== null && p.cambio !== undefined ? (
              <Text style={styles.cambioInfo}>
                Pagó con {p.montoPagado} Bs • Cambio: {p.cambio} Bs
              </Text>
            ) : null}

            {!p.pagado && (
              <TouchableOpacity
                style={styles.cobrarBtn}
                onPress={() => setSelectedPedido({ pedido: p, breakdown })}
              >
                <Ionicons name="cash-outline" size={16} color="#FFFFFF" />
                <Text style={styles.cobrarBtnText}>Cobrar ahora</Text>
              </TouchableOpacity>
            )}
            {p.modalidad === 'FERIA' && !p.platosRecogidos && puedeRecogerPlatos && (
              <TouchableOpacity style={styles.recogerPlatosBtn} onPress={() => handleRecogerPlatos(p)}>
                <Ionicons name="restaurant-outline" size={16} color="#FFFFFF" />
                <Text style={styles.recogerPlatosText}>Recoger platos</Text>
              </TouchableOpacity>
            )}
            {onEditPedido && p.estado === 'PENDIENTE' && !p.pagado && (
              <TouchableOpacity
                style={[styles.recogerPlatosBtn, { backgroundColor: COLORS.info }]}
                onPress={() => onEditPedido(p)}
              >
                <Ionicons name="create-outline" size={16} color="#FFFFFF" />
                <Text style={styles.recogerPlatosText}>Editar pedido</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      <CobrarModal
        visible={Boolean(selectedPedido)}
        totalCalculado={
          selectedPedido
            ? Number(
                selectedPedido.pedido.totalFinal ??
                  selectedPedido.pedido.totalCalculado ??
                  0,
              ) || selectedPedido.breakdown.total
            : 0
        }
        breakdown={selectedPedido?.breakdown}
        title={`Cobrar ${selectedPedido?.pedido.ticketNumero || selectedPedido?.pedido.referencia || 'Pedido'}`}
        onClose={() => setSelectedPedido(null)}
        onConfirm={handleConfirmCobro}
      />

      <Modal
        visible={qrModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModalOpen(false)}
      >
        <View style={styles.qrOverlay}>
          <View style={styles.qrModalCard}>
            <View style={styles.qrModalHeader}>
              <Text style={styles.qrModalTitle}>QR Yape para Cobrar</Text>
              <TouchableOpacity onPress={() => setQrModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Image
              source={QR_YAPE_IMAGE}
              style={styles.qrModalImage}
              resizeMode="contain"
            />
            <TouchableOpacity
              style={styles.qrCloseBtn}
              onPress={() => setQrModalOpen(false)}
            >
              <Text style={styles.qrCloseBtnText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  content: {
    padding: 14,
    paddingBottom: 32,
    gap: 12,
  },
  dateBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  dateTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  dateTabActive: {
    backgroundColor: COLORS.text,
  },
  dateTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dateTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  rangeField: {
    flex: 1,
    gap: 3,
  },
  rangeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  rangeInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  rangeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  filterChip: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  heroSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1C1613',
    borderRadius: 22,
    padding: 18,
    ...CARD_SHADOW,
  },
  heroLeft: {
    gap: 4,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FB923C',
    letterSpacing: 0.8,
  },
  heroTotal: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: '#D6D3D1',
    fontWeight: '600',
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(249,83,30,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  kpiVal: {
    fontSize: 22,
    fontWeight: '900',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  platosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  platoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  platoQty: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  platoNombre: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 4,
  },
  ordersList: {
    gap: 12,
  },
  ordersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  orderCardTablet: {
    width: '49%',
  },
  orderCardWide: {
    width: '32.4%',
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  orderRef: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  orderMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  orderMonto: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginTop: 2,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  orderBreakdown: {
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 3,
  },
  orderLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderLineText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  orderLinePrice: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  cambioInfo: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  cobrarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 2,
  },
  cobrarBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  recogerPlatosBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: COLORS.success, paddingVertical: 11, borderRadius: 12,
  },
  recogerPlatosText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  paymentFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  kpiSplitText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
    marginTop: 4,
  },
  qrOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  qrModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    gap: 14,
    ...CARD_SHADOW,
  },
  qrModalHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  qrModalImage: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1,
    borderRadius: 14,
  },
  qrCloseBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  qrCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
