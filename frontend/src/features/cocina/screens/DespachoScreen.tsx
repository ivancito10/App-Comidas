import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pedido } from '../../../types/pedido.types';
import { DishFilter, PedidoCard } from '../components/PedidoCard';
import { useColaCocina } from '../hooks/useColaCocina';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

type SourceFilter =
  | { kind: 'TODOS' }
  | { kind: 'MESA' }
  | { kind: 'LLEVAR' }
  | { kind: 'FERIA' }
  | { kind: 'VENDEDOR'; nombre: string };

interface DespachoScreenProps {
  usuarioId?: string;
  usuarioNombre?: string;
  aislarUsuario?: boolean;
  canDispatch?: boolean;
  canManageOrders?: boolean;
  showFeriaFilter?: boolean;
  onEditPedido?: (pedido: Pedido) => void;
}

function getTicketOrder(pedido: Pedido): number {
  const digits = (pedido.ticketNumero ?? '').replace(/\D+/g, '');
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

type CocinaTabFilter = DishFilter | 'ENTREGAS' | 'DESPACHADOS' | 'CANCELADOS';

const DISH_TABS: Array<{
  key: CocinaTabFilter;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'TODOS', label: 'Todos los platos', icon: 'layers-outline' },
  { key: 'SOPAS', label: 'Solo Sopas', icon: 'cafe-outline' },
  { key: 'SEGUNDOS', label: 'Solo Segundos', icon: 'restaurant-outline' },
  { key: 'ENTREGAS', label: 'Entregas Feria', icon: 'bag-check-outline' },
  { key: 'DESPACHADOS', label: 'Despachados', icon: 'checkmark-done-outline' },
  { key: 'CANCELADOS', label: 'Cancelados', icon: 'close-circle-outline' },
];

export const DespachoScreen: React.FC<DespachoScreenProps> = ({
  usuarioNombre,
  aislarUsuario = false,
  canDispatch = true,
  canManageOrders = true,
  showFeriaFilter = true,
  onEditPedido,
}) => {
  const {
    pedidos,
    loading,
    voiceEnabled,
    setVoiceEnabled,
    dispatchingId,
    despacharPedido,
    deshacerDespacho,
    cancelarPedido,
    reactivarPedido,
    despacharParcial,
    servirItem,
    entregarParcial,
    refreshCola,
  } = useColaCocina();

  const handleServirItem = (pedidoId: string, itemId: string, servido: boolean) => {
    servirItem(pedidoId, itemId, servido).catch(() => {
      Alert.alert('Error', 'No se pudo actualizar el estado del plato.');
    });
  };

  const handleReactivarPedido = (pedido: Pedido) => {
    reactivarPedido(pedido.id).catch((err: any) => {
      Alert.alert(
        'No se pudo activar',
        err?.response?.data?.message || 'No se pudo activar el pedido.',
      );
    });
  };

  const handleDeshacerDespacho = (pedido: Pedido) => {
    deshacerDespacho(pedido.id).catch(() => {
      Alert.alert('Error', 'No se pudo retroceder el pedido a pendiente.');
    });
  };

  const handleCancelarPedido = (pedido: Pedido) => {
    const label = pedido.ticketNumero
      ? `Ticket ${pedido.ticketNumero}`
      : pedido.referencia || 'este pedido';
    const runCancel = () => {
      cancelarPedido(pedido.id).catch(() => {
        Alert.alert('Error', 'No se pudo cancelar el pedido.');
      });
    };

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(`¿Seguro que deseas cancelar ${label}? Se devolverá el stock.`)
      ) {
        runCancel();
      }
      return;
    }

    Alert.alert(
      'Cancelar pedido',
      `¿Seguro que deseas cancelar ${label}? Se devolverá el stock.`,
      [
        { text: 'No', style: 'cancel' },
        { text: 'Sí, cancelar', style: 'destructive', onPress: runCancel },
      ],
    );
  };

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>({ kind: 'TODOS' });
  const [dishFilter, setDishFilter] = useState<CocinaTabFilter>('TODOS');
  const { width } = useWindowDimensions();
  const numColumns = width >= 1200 ? 3 : width >= 768 ? 2 : 1;

  const basePedidos = useMemo(() => {
    if (!aislarUsuario || !usuarioNombre) return pedidos;
    return pedidos.filter((p) => p.vendedorNombre === usuarioNombre);
  }, [pedidos, aislarUsuario, usuarioNombre]);

  const vendedoresFeria = useMemo(() => {
    const names = new Set<string>();
    for (const p of basePedidos) {
      if (p.vendedorNombre) names.add(p.vendedorNombre);
    }
    return Array.from(names);
  }, [basePedidos]);

  const filteredPedidos = useMemo(() => {
    const list = basePedidos.filter((p) => {
      if (sourceFilter.kind === 'MESA') {
        if (p.modalidad !== 'MESA') return false;
        const hasMatchingEnMesa = p.items.some((it) => {
          if (it.paraLlevar) return false;
          if (dishFilter === 'SOPAS') return Boolean(it.sopaNombre);
          if (dishFilter === 'SEGUNDOS') return Boolean(it.segundoNombre);
          return true;
        });
        if (!hasMatchingEnMesa) return false;
      }
      if (sourceFilter.kind === 'LLEVAR' && p.modalidad !== 'LLEVAR') {
        const hasMatchingParaLlevar = p.items.some((it) => {
          if (!it.paraLlevar) return false;
          if (dishFilter === 'SOPAS') return Boolean(it.sopaNombre);
          if (dishFilter === 'SEGUNDOS') return Boolean(it.segundoNombre);
          return true;
        });
        if (!hasMatchingParaLlevar) return false;
      }
      if (sourceFilter.kind === 'FERIA' && p.modalidad !== 'FERIA') return false;
      if (
        sourceFilter.kind === 'VENDEDOR' &&
        p.vendedorNombre !== sourceFilter.nombre
      ) {
        return false;
      }

      if (dishFilter === 'DESPACHADOS') {
        return p.estado === 'DESPACHADO';
      }

      if (dishFilter === 'CANCELADOS') {
        return p.estado === 'CANCELADO';
      }

      if (p.estado !== 'PENDIENTE') {
        return false;
      }

      if (dishFilter === 'SOPAS') {
        return p.items.some((it) => Boolean(it.sopaNombre));
      }
      if (dishFilter === 'SEGUNDOS') {
        return p.items.some((it) => Boolean(it.segundoNombre));
      }
      return true;
    });

    // Mover tarjetas ya servidas al final manteniendo pendientes arriba
    const isCardServed = (p: Pedido): boolean => {
      const visible = p.items.filter((it) => {
        if (sourceFilter.kind === 'LLEVAR' && p.modalidad !== 'LLEVAR' && !it.paraLlevar) {
          return false;
        }
        if (sourceFilter.kind === 'MESA' && it.paraLlevar) return false;
        if (dishFilter === 'SOPAS') return Boolean(it.sopaNombre);
        if (dishFilter === 'SEGUNDOS') return Boolean(it.segundoNombre);
        return true;
      });
      if (visible.length === 0) return false;
      return visible.every((it) => {
        if (it.servido !== undefined) return Boolean(it.servido);
        if (it.sopaNombre && !it.segundoNombre) return Boolean(p.sopasServidas);
        if (it.segundoNombre && !it.sopaNombre) return Boolean(p.segundosServidos);
        return Boolean(p.sopasServidas) && Boolean(p.segundosServidos);
      });
    };

    return [...list].sort((a, b) => {
      const aServed = isCardServed(a);
      const bServed = isCardServed(b);
      if (aServed !== bServed) return aServed ? 1 : -1;
      const ticketDiff = getTicketOrder(a) - getTicketOrder(b);
      if (ticketDiff !== 0) return ticketDiff;
      return new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime();
    });
  }, [basePedidos, sourceFilter, dishFilter]);

  const entregasData = useMemo(() => {
    const base = basePedidos
      .filter((p) => {
        if (p.estado === 'CANCELADO') return false;
        if (p.modalidad !== 'FERIA') return false;
        if (
          sourceFilter.kind === 'VENDEDOR' &&
          p.vendedorNombre !== sourceFilter.nombre
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = getTicketOrder(a) - getTicketOrder(b);
        if (diff !== 0) return diff;
        return new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime();
      });

    const listosParaEntregar = base.filter((p) => {
      const hasSopas = p.items.some((i) => Boolean(i.sopaNombre));
      const hasSegundos = p.items.some((i) => Boolean(i.segundoNombre));
      const sopasListas = Boolean(p.sopasServidas) && !p.sopasEntregadas;
      const segundosListos = Boolean(p.segundosServidos) && !p.segundosEntregados;
      return (hasSopas && sopasListas) || (hasSegundos && segundosListos);
    });

    const faltaSegundo = base.filter((p) => {
      const hasSopas = p.items.some((i) => Boolean(i.sopaNombre));
      const hasSegundos = p.items.some((i) => Boolean(i.segundoNombre));
      return (
        hasSopas &&
        Boolean(p.sopasEntregadas) &&
        hasSegundos &&
        !p.segundosEntregados
      );
    });

    return { listosParaEntregar, faltaSegundo };
  }, [basePedidos, sourceFilter]);

  const handleEntregar = (id: string, tipo: 'SOPA' | 'SEGUNDO') => {
    entregarParcial(id, tipo).catch(() => {
      Alert.alert('Error', 'No se pudo marcar como entregado.');
    });
  };

  const handleEntregarTodoLote = async () => {
    for (const p of entregasData.listosParaEntregar) {
      const hasSopas = p.items.some((i) => Boolean(i.sopaNombre));
      const hasSegundos = p.items.some((i) => Boolean(i.segundoNombre));
      if (hasSopas && p.sopasServidas && !p.sopasEntregadas) {
        await entregarParcial(p.id, 'SOPA').catch(() => {});
      }
      if (hasSegundos && p.segundosServidos && !p.segundosEntregados) {
        await entregarParcial(p.id, 'SEGUNDO').catch(() => {});
      }
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={styles.countWrap}>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {dishFilter === 'ENTREGAS'
                ? entregasData.listosParaEntregar.length
                : filteredPedidos.length}
            </Text>
          </View>
          <Text style={styles.countText}>
            {dishFilter === 'ENTREGAS'
              ? 'Listos para entregar'
              : dishFilter === 'CANCELADOS'
                ? 'Cancelados'
                : dishFilter === 'DESPACHADOS'
                  ? 'Despachados'
                  : 'Pendientes'}
          </Text>
        </View>

        <View style={styles.voicePill}>
          <Ionicons
            name={voiceEnabled ? 'volume-high' : 'volume-mute'}
            size={18}
            color={voiceEnabled ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={styles.voiceLabel}>Voz</Text>
          <Switch
            value={voiceEnabled}
            onValueChange={setVoiceEnabled}
            trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
            thumbColor={voiceEnabled ? COLORS.primary : '#F4F4F5'}
          />
        </View>
      </View>

      {/* Filtro 1: Todos | Mesa | Para llevar | Feria | Personas */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              sourceFilter.kind === 'TODOS' && styles.filterChipActive,
            ]}
            onPress={() => setSourceFilter({ kind: 'TODOS' })}
          >
            <Text
              style={[
                styles.filterChipText,
                sourceFilter.kind === 'TODOS' && styles.filterChipTextActive,
              ]}
            >
              Todos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              sourceFilter.kind === 'MESA' && {
                backgroundColor: COLORS.info,
                borderColor: COLORS.info,
              },
            ]}
            onPress={() => setSourceFilter({ kind: 'MESA' })}
          >
            <Ionicons
              name="restaurant-outline"
              size={13}
              color={sourceFilter.kind === 'MESA' ? '#FFFFFF' : COLORS.info}
            />
            <Text
              style={[
                styles.filterChipText,
                sourceFilter.kind === 'MESA' && styles.filterChipTextActive,
              ]}
            >
              Mesa
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              sourceFilter.kind === 'LLEVAR' && styles.filterChipActive,
            ]}
            onPress={() => setSourceFilter({ kind: 'LLEVAR' })}
          >
            <Ionicons
              name="bag-handle-outline"
              size={13}
              color={sourceFilter.kind === 'LLEVAR' ? '#FFFFFF' : COLORS.primary}
            />
            <Text
              style={[
                styles.filterChipText,
                sourceFilter.kind === 'LLEVAR' && styles.filterChipTextActive,
              ]}
            >
              Para llevar
            </Text>
          </TouchableOpacity>

          {showFeriaFilter && (
            <TouchableOpacity
              style={[
                styles.filterChip,
                sourceFilter.kind === 'FERIA' && {
                  backgroundColor: COLORS.success,
                  borderColor: COLORS.success,
                },
              ]}
              onPress={() => setSourceFilter({ kind: 'FERIA' })}
            >
              <Ionicons
                name="storefront-outline"
                size={13}
                color={
                  sourceFilter.kind === 'FERIA' ? '#FFFFFF' : COLORS.success
                }
              />
              <Text
                style={[
                  styles.filterChipText,
                  sourceFilter.kind === 'FERIA' && styles.filterChipTextActive,
                ]}
              >
                Feria
              </Text>
            </TouchableOpacity>
          )}

          {!aislarUsuario &&
            vendedoresFeria.map((nombre) => {
              const active =
                sourceFilter.kind === 'VENDEDOR' &&
                sourceFilter.nombre === nombre;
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
                  onPress={() => setSourceFilter({ kind: 'VENDEDOR', nombre })}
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
      </View>

      {/* Filtro 2: Todos los platos | Solo Sopas | Solo Segundos | Despachados */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dishTabsScroll}
          style={styles.filterScroll}
        >
          {DISH_TABS.map((tab) => {
            const active = dishFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.dishTab, active && styles.dishTabActive]}
                onPress={() => setDishFilter(tab.key)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={14}
                  color={active ? '#FFFFFF' : COLORS.textSecondary}
                />
                <Text
                  style={[styles.dishTabText, active && styles.dishTabTextActive]}
                >
                  {tab.label}
                  {tab.key === 'ENTREGAS' &&
                  entregasData.listosParaEntregar.length > 0
                    ? ` (${entregasData.listosParaEntregar.length})`
                    : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {dishFilter === 'ENTREGAS' ? (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refreshCola}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={styles.entregaHeaderRow}>
            <Text style={styles.entregaSectionTitle}>
              1. Listo para recoger y entregar ({entregasData.listosParaEntregar.length})
            </Text>
            {entregasData.listosParaEntregar.length > 0 && (
              <TouchableOpacity
                style={styles.entregaAllBtn}
                onPress={() => void handleEntregarTodoLote()}
              >
                <Ionicons name="checkmark-done" size={14} color="#FFFFFF" />
                <Text style={styles.entregaAllBtnText}>Todo entregado</Text>
              </TouchableOpacity>
            )}
          </View>

          {entregasData.listosParaEntregar.length === 0 ? (
            <View style={styles.entregaEmptyBox}>
              <Text style={styles.entregaEmptyText}>
                No hay platos servidos pendientes de entregar.
              </Text>
            </View>
          ) : (
            entregasData.listosParaEntregar.map((p) => {
              const hasSopas = p.items.some((i) => Boolean(i.sopaNombre));
              const hasSegundos = p.items.some((i) => Boolean(i.segundoNombre));
              const sopaLista =
                hasSopas && Boolean(p.sopasServidas) && !p.sopasEntregadas;
              const segListo =
                hasSegundos && Boolean(p.segundosServidos) && !p.segundosEntregados;
              return (
                <View key={p.id} style={styles.entregaCard}>
                  <View style={styles.entregaCardTop}>
                    <Text style={styles.entregaTicket}>
                      {p.ticketNumero ? `Ticket ${p.ticketNumero}` : p.modalidad}
                      {p.referencia ? ` • ${p.referencia}` : ''}
                    </Text>
                    {p.vendedorNombre && (
                      <Text style={styles.entregaVendedor}>{p.vendedorNombre}</Text>
                    )}
                  </View>

                  {sopaLista && (
                    <View style={styles.entregaRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.entregaGroupLabel}>SOPAS LISTAS:</Text>
                        {p.items
                          .filter((i) => Boolean(i.sopaNombre))
                          .map((i, idx) => (
                            <Text key={idx} style={styles.entregaDishText}>
                              • {i.cantidad}x {i.sopaNombre}
                            </Text>
                          ))}
                      </View>
                      <TouchableOpacity
                        style={styles.entregaBtn}
                        onPress={() => handleEntregar(p.id, 'SOPA')}
                        disabled={dispatchingId === p.id}
                      >
                        <Text style={styles.entregaBtnText}>Sopa entregada</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {segListo && (
                    <View style={styles.entregaRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.entregaGroupLabel}>SEGUNDOS LISTOS:</Text>
                        {p.items
                          .filter((i) => Boolean(i.segundoNombre))
                          .map((i, idx) => (
                            <Text key={idx} style={styles.entregaDishText}>
                              • {i.cantidad}x {i.segundoNombre}
                              {i.presa ? ` (${i.presa})` : ''}
                            </Text>
                          ))}
                      </View>
                      <TouchableOpacity
                        style={[styles.entregaBtn, { backgroundColor: COLORS.primary }]}
                        onPress={() => handleEntregar(p.id, 'SEGUNDO')}
                        disabled={dispatchingId === p.id}
                      >
                        <Text style={styles.entregaBtnText}>Segundo entregado</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}

          <Text style={[styles.entregaSectionTitle, { marginTop: 18, marginBottom: 8 }]}>
            2. Falta entregar Segundo (Sopa ya entregada) ({entregasData.faltaSegundo.length})
          </Text>

          {entregasData.faltaSegundo.length === 0 ? (
            <View style={styles.entregaEmptyBox}>
              <Text style={styles.entregaEmptyText}>
                No hay pedidos esperando segundo tras entregar sopa.
              </Text>
            </View>
          ) : (
            entregasData.faltaSegundo.map((p) => (
              <View key={p.id} style={styles.entregaCard}>
                <View style={styles.entregaCardTop}>
                  <Text style={styles.entregaTicket}>
                    {p.ticketNumero ? `Ticket ${p.ticketNumero}` : p.modalidad}
                    {p.referencia ? ` • ${p.referencia}` : ''}
                  </Text>
                  <View
                    style={[
                      styles.entregaStatusPill,
                      {
                        backgroundColor: p.segundosServidos
                          ? COLORS.successSoft
                          : COLORS.warningSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.entregaStatusText,
                        {
                          color: p.segundosServidos
                            ? COLORS.success
                            : COLORS.warning,
                        },
                      ]}
                    >
                      {p.segundosServidos ? 'Listo en cocina' : 'En preparación'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.entregaSubBadge}>✓ Sopa ya entregada</Text>
                {p.items
                  .filter((i) => Boolean(i.segundoNombre))
                  .map((i, idx) => (
                    <Text key={idx} style={styles.entregaDishText}>
                      • Falta: {i.cantidad}x {i.segundoNombre}
                      {i.presa ? ` (${i.presa})` : ''}
                      {i.guarnicion ? ` • ${i.guarnicion.toLowerCase()}` : ''}
                    </Text>
                  ))}
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <FlatList
          style={styles.list}
        key={`cols-${numColumns}`}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
        data={filteredPedidos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshCola}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <View style={numColumns > 1 ? styles.gridItem : undefined}>
            <PedidoCard
              pedido={item}
              onDespachar={despacharPedido}
              onDeshacerDespacho={canDispatch ? handleDeshacerDespacho : undefined}
              onDespacharParcial={despacharParcial}
              onServirItem={canDispatch ? handleServirItem : undefined}
              onEdit={canManageOrders ? onEditPedido : undefined}
              onCancel={canManageOrders ? handleCancelarPedido : undefined}
              onReactivar={canManageOrders ? handleReactivarPedido : undefined}
              canDispatch={canDispatch}
              onlyParaLlevar={sourceFilter.kind === 'LLEVAR'}
              onlyEnMesa={sourceFilter.kind === 'MESA'}
              dispatching={dispatchingId === item.id}
              dishFilter={
                dishFilter === 'DESPACHADOS' || dishFilter === 'CANCELADOS'
                  ? 'TODOS'
                  : dishFilter
              }
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="checkmark-done" size={34} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyTitle}>
              {dishFilter === 'CANCELADOS'
                ? 'Sin pedidos cancelados'
                : dishFilter === 'DESPACHADOS'
                  ? 'Sin pedidos despachados'
                  : 'Sin pedidos pendientes'}
            </Text>
            <Text style={styles.emptySubtitle}>
              No hay pedidos en esta vista o filtro.
            </Text>
          </View>
        }
      />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  topBar: {
    flexShrink: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  countWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countBadge: {
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countBadgeText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.primary,
  },
  countText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  voicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterWrap: {
    flexShrink: 0,
    marginTop: 4,
    marginBottom: 2,
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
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
  dishTabsRow: {
    flexShrink: 0,
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  dishTabsScroll: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    gap: 8,
    alignItems: 'center',
  },
  list: {
    flex: 1,
  },
  dishTab: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
  },
  dishTabActive: {
    backgroundColor: COLORS.text,
  },
  dishTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dishTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    padding: 14,
    paddingBottom: 28,
  },
  columnWrapper: {
    gap: 12,
    alignItems: 'flex-start',
  },
  gridItem: {
    flex: 1,
  },
  emptyBox: {
    marginTop: 56,
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  entregaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  entregaSectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
    flex: 1,
  },
  entregaAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.success,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  entregaAllBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  entregaEmptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  entregaEmptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  entregaCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    gap: 8,
    ...CARD_SHADOW,
  },
  entregaCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entregaTicket: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
    flex: 1,
  },
  entregaVendedor: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  entregaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF8F5',
    borderRadius: 12,
    padding: 10,
  },
  entregaGroupLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  entregaDishText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  entregaBtn: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  entregaBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  entregaStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  entregaStatusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  entregaSubBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.success,
  },
});
