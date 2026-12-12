import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Guarnicion,
  ModalidadPedido,
  Pedido,
  UsuarioRol,
  Plato,
  Referencia,
} from '../../../types/pedido.types';
import { apiClient } from '../../../core/api/axios.client';
import { ModalidadTabs } from '../components/ModalidadTabs';
import { PlatoSelectorGrid } from '../components/PlatoSelectorGrid';
import { NotasChips } from '../components/NotasChips';
import { useCrearPedido } from '../hooks/useCrearPedido';
import { CobrarModal } from '../../../components/CobrarModal';
import { calculateOrderBreakdown } from '../../../utils/pricing';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../../../theme/theme';

interface OrderLine {
  lineKey: string;
  tipo: 'SOPA' | 'SEGUNDO';
  platoId: string;
  plato: Plato;
  nombre: string;
  guarnicion: Guarnicion | null;
  presa: string | null;
  notas: string[];
  cantidad: number;
  paraLlevar: boolean;
}

interface TomaPedidoScreenProps {
  mesas: Referencia[];
  caseras: Referencia[];
  vendedorNombre?: string | null;
  usuarioRol?: UsuarioRol;
  usuarioId?: string;
  initialModalidad?: ModalidadPedido;
  initialReferencia?: string;
  editingPedido?: Pedido | null;
  onClearEditing?: () => void;
  onOrderSubmitted?: () => void;
}

const GUARNICIONES: Array<{ key: Guarnicion | null; label: string }> = [
  { key: null, label: 'Normal' },
  { key: 'ARROZ', label: 'Arroz' },
  { key: 'FIDEO', label: 'Fideo' },
  { key: 'MIXTO', label: 'Mixto' },
];

export const TomaPedidoScreen: React.FC<TomaPedidoScreenProps> = ({
  mesas,
  caseras,
  vendedorNombre = null,
  usuarioRol,
  usuarioId,
  initialModalidad = 'MESA',
  initialReferencia = '',
  editingPedido = null,
  onClearEditing,
  onOrderSubmitted,
}) => {
  const {
    sopasDisponibles,
    segundosDisponibles,
    sending,
    isOnline,
    pendingOfflineCount,
    lastReadyAlert,
    clearReadyAlert,
    enviarPedido,
    syncOfflineQueue,
  } = useCrearPedido();

  const [modalidad, setModalidad] = useState<ModalidadPedido>(initialModalidad);
  const [ticketNumero, setTicketNumero] = useState('');
  const [referencia, setReferencia] = useState(initialReferencia);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [activeLineKey, setActiveLineKey] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [cobrarOpen, setCobrarOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [localEditingPedido, setLocalEditingPedido] = useState<Pedido | null>(null);
  const [createdPedido, setCreatedPedido] = useState<Pedido | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const activeEditingPedido = editingPedido ?? localEditingPedido;

  const loadPedidoIntoForm = (pedido: Pedido) => {
    setModalidad(pedido.modalidad);
    setTicketNumero(pedido.ticketNumero ?? '');
    setReferencia(pedido.referencia ?? '');

    const loadedLines: OrderLine[] = [];
    pedido.items.forEach((item, idx) => {
      if (item.sopaId) {
        const found = sopasDisponibles.find((s) => s.id === item.sopaId);
        const plato: Plato = found ?? {
          id: item.sopaId,
          nombre: item.sopaNombre ?? 'Sopa',
          tipo: 'SOPA',
          precioAlmuerzo: 6,
          precioSuelto: 6,
          activoHoy: true,
          agotado: false,
        };
        loadedLines.push({
          lineKey: `edit-sopa-${item.id}-${idx}`,
          tipo: 'SOPA',
          platoId: plato.id,
          plato,
          nombre: plato.nombre,
          guarnicion: null,
          presa: null,
          notas: [...(item.notas ?? [])],
          cantidad: item.cantidad,
          paraLlevar: Boolean(item.paraLlevar),
        });
      }
      if (item.segundoId) {
        const found = segundosDisponibles.find((s) => s.id === item.segundoId);
        const plato: Plato = found ?? {
          id: item.segundoId,
          nombre: item.segundoNombre ?? 'Segundo',
          tipo: 'SEGUNDO',
          precioAlmuerzo: 15,
          precioSuelto: 12,
          activoHoy: true,
          agotado: false,
        };
        loadedLines.push({
          lineKey: `edit-seg-${item.id}-${idx}`,
          tipo: 'SEGUNDO',
          platoId: plato.id,
          plato,
          nombre: plato.nombre,
          guarnicion: item.guarnicion ?? null,
          presa: item.presa ?? null,
          notas: [...(item.notas ?? [])],
          cantidad: item.cantidad,
          paraLlevar: Boolean(item.paraLlevar),
        });
      }
    });

    setLines(loadedLines);
    setActiveLineKey(loadedLines[0]?.lineKey ?? null);
    setCustomNote('');
  };

  useEffect(() => {
    if (editingPedido) {
      setLocalEditingPedido(null);
      loadPedidoIntoForm(editingPedido);
    }
  }, [editingPedido]);

  useEffect(() => {
    if (!activeEditingPedido) {
      setModalidad(initialModalidad);
      setReferencia(initialReferencia);
    }
  }, [initialModalidad, initialReferencia, activeEditingPedido]);

  const sopaCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) {
      if (l.tipo === 'SOPA') map[l.platoId] = (map[l.platoId] ?? 0) + l.cantidad;
    }
    return map;
  }, [lines]);

  const segundoCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) {
      if (l.tipo === 'SEGUNDO') map[l.platoId] = (map[l.platoId] ?? 0) + l.cantidad;
    }
    return map;
  }, [lines]);

  const incrementPlato = (plato: Plato, tipo: 'SOPA' | 'SEGUNDO') => {
    const currentTotalForPlato = lines
      .filter((l) => l.tipo === tipo && l.platoId === plato.id)
      .reduce((acc, l) => acc + l.cantidad, 0);

    if (
      plato.cantidadDisponible !== null &&
      plato.cantidadDisponible !== undefined &&
      currentTotalForPlato >= plato.cantidadDisponible
    ) {
      Alert.alert(
        'Stock máximo alcanzado',
        `Solo quedan ${plato.cantidadDisponible} unidad(es) de ${plato.nombre}.`,
      );
      return;
    }

    setLines((prev) => {
      const existingIdx = prev.findIndex(
        (l) => l.tipo === tipo && l.platoId === plato.id,
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          cantidad: next[existingIdx].cantidad + 1,
        };
        setActiveLineKey(next[existingIdx].lineKey);
        return next;
      }
      const firstAvailablePresa =
        tipo === 'SEGUNDO' && plato.presas && plato.presas.length > 0
          ? (plato.presas.find((p) => p.cantidad > 0)?.nombre ?? null)
          : null;
      const newLine: OrderLine = {
        lineKey: `${tipo}-${plato.id}-${Date.now()}`,
        tipo,
        platoId: plato.id,
        plato,
        nombre: plato.nombre,
        guarnicion: null,
        presa: firstAvailablePresa,
        notas: [],
        cantidad: 1,
        paraLlevar: false,
      };
      setActiveLineKey(newLine.lineKey);
      return [...prev, newLine];
    });
  };

  const decrementPlato = (platoId: string, tipo: 'SOPA' | 'SEGUNDO') => {
    setLines((prev) => {
      const idx = [...prev]
        .reverse()
        .findIndex((l) => l.tipo === tipo && l.platoId === platoId);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      if (target.cantidad <= 1) {
        const next = prev.filter((_, i) => i !== realIdx);
        if (activeLineKey === target.lineKey) {
          setActiveLineKey(next[next.length - 1]?.lineKey ?? null);
        }
        return next;
      }
      const next = [...prev];
      next[realIdx] = { ...target, cantidad: target.cantidad - 1 };
      return next;
    });
  };

  const splitLine = (lineKey: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.lineKey === lineKey);
      if (idx === -1 || prev[idx].cantidad <= 1) return prev;
      const target = prev[idx];
      const next = [...prev];
      next[idx] = { ...target, cantidad: target.cantidad - 1 };
      const cloned: OrderLine = {
        ...target,
        lineKey: `${target.tipo}-${target.platoId}-${Date.now()}`,
        cantidad: 1,
      };
      next.splice(idx + 1, 0, cloned);
      setActiveLineKey(cloned.lineKey);
      return next;
    });
  };

  const updateLineGuarnicion = (lineKey: string, guarnicion: Guarnicion | null) => {
    setLines((prev) =>
      prev.map((l) => (l.lineKey === lineKey ? { ...l, guarnicion } : l)),
    );
  };

  const updateLinePresa = (lineKey: string, presa: string | null) => {
    setLines((prev) =>
      prev.map((l) => (l.lineKey === lineKey ? { ...l, presa } : l)),
    );
  };

  const toggleLineParaLlevar = (lineKey: string) => {
    setLines((prev) =>
      prev.map((l) =>
        l.lineKey === lineKey ? { ...l, paraLlevar: !l.paraLlevar } : l,
      ),
    );
  };

  const toggleLineNota = (lineKey: string, nota: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.lineKey !== lineKey) return l;
        const exists = l.notas.includes(nota);
        return {
          ...l,
          notas: exists ? l.notas.filter((n) => n !== nota) : [...l.notas, nota],
        };
      }),
    );
  };

  const addCustomNotaToLine = (lineKey: string) => {
    const clean = customNote.trim();
    if (!clean) return;
    setLines((prev) =>
      prev.map((l) => {
        if (l.lineKey !== lineKey) return l;
        if (l.notas.includes(clean)) return l;
        return { ...l, notas: [...l.notas, clean] };
      }),
    );
    setCustomNote('');
  };

  const activeLine = useMemo(
    () => lines.find((l) => l.lineKey === activeLineKey) ?? lines[lines.length - 1] ?? null,
    [lines, activeLineKey],
  );

  const deductionSummary = useMemo(() => {
    let totalSopas = 0;
    let totalSegundos = 0;
    for (const l of lines) {
      if (l.tipo === 'SOPA') totalSopas += l.cantidad;
      else totalSegundos += l.cantidad;
    }
    const almuerzos = Math.min(totalSopas, totalSegundos);
    const sopasSueltas = Math.max(0, totalSopas - totalSegundos);
    const segundosSueltos = Math.max(0, totalSegundos - totalSopas);

    const parts: string[] = [];
    if (almuerzos > 0) {
      parts.push(`${almuerzos} ${almuerzos === 1 ? 'almuerzo' : 'almuerzos'}`);
    }
    if (sopasSueltas > 0) {
      parts.push(`${sopasSueltas} ${sopasSueltas === 1 ? 'sopa suelta' : 'sopas sueltas'}`);
    }
    if (segundosSueltos > 0) {
      parts.push(
        `${segundosSueltos} ${segundosSueltos === 1 ? 'segundo suelto' : 'segundos sueltos'}`,
      );
    }
    return {
      totalPlatos: totalSopas + totalSegundos,
      label: parts.length > 0 ? parts.join(' + ') : 'Toca las sopas o segundos',
    };
  }, [lines]);

  const breakdown = useMemo(
    () =>
      calculateOrderBreakdown(
        lines.map((l) => ({
          tipo: l.tipo,
          plato: l.plato,
          cantidad: l.cantidad,
        })),
        modalidad,
      ),
    [lines, modalidad],
  );
  const totalCalculado = breakdown.total;

  const handleEnviar = async (payment?: {
    totalFinal: number;
    montoPagado: number | null;
    cambio: number | null;
    metodoPago: 'EFECTIVO' | 'QR';
  }) => {
    if (lines.length === 0) {
      Alert.alert('Falta seleccionar', 'Elige al menos una sopa o un segundo.');
      return;
    }

    const pendingCustom = customNote.trim();
    const finalItems = lines.map((l) => {
      const mergedNotas =
        pendingCustom && activeLine?.lineKey === l.lineKey && !l.notas.includes(pendingCustom)
          ? [...l.notas, pendingCustom]
          : l.notas;
      return {
        sopaId: l.tipo === 'SOPA' ? l.platoId : null,
        segundoId: l.tipo === 'SEGUNDO' ? l.platoId : null,
        guarnicion: l.tipo === 'SEGUNDO' ? l.guarnicion : null,
        presa: l.tipo === 'SEGUNDO' ? l.presa : null,
        notas: mergedNotas,
        cantidad: l.cantidad,
        paraLlevar: modalidad === 'LLEVAR' ? false : l.paraLlevar,
      };
    });

    if (activeEditingPedido) {
      setSavingEdit(true);
      try {
        const { data: updated } = await apiClient.patch<Pedido>(
          `/pedidos/${activeEditingPedido.id}`,
          {
            modalidad,
            ticketNumero: ticketNumero.trim() || null,
            referencia: referencia.trim() || null,
            totalCalculado,
            totalFinal: payment ? payment.totalFinal : totalCalculado,
            montoPagado: payment ? payment.montoPagado : activeEditingPedido.montoPagado ?? null,
            cambio: payment ? payment.cambio : activeEditingPedido.cambio ?? null,
            pagado: payment ? true : Boolean(activeEditingPedido.pagado),
            items: finalItems,
          },
        );
        setLines([]);
        setActiveLineKey(null);
        setCustomNote('');
        setTicketNumero('');
        setReferencia('');
        setCobrarOpen(false);
        setLocalEditingPedido(null);
        onClearEditing?.();
        if (onOrderSubmitted) {
          onOrderSubmitted();
        } else {
          setCreatedPedido(updated);
        }
        setFeedback('Pedido actualizado');
        setTimeout(() => setFeedback(null), 2400);
      } catch (err: any) {
        Alert.alert(
          'No se pudo actualizar',
          err?.response?.data?.message || 'Ocurrió un error al actualizar el pedido.',
        );
      } finally {
        setSavingEdit(false);
      }
      return;
    }

    const result = await enviarPedido({
      modalidad,
      ticketNumero: ticketNumero.trim() || null,
      referencia: referencia.trim() || null,
      vendedorNombre: vendedorNombre || null,
      usuarioId,
      totalCalculado,
      totalFinal: payment ? payment.totalFinal : totalCalculado,
      montoPagado: payment ? payment.montoPagado : null,
      cambio: payment ? payment.cambio : null,
      pagado: Boolean(payment),
      metodoPago: payment ? payment.metodoPago : 'EFECTIVO',
      items: finalItems,
    });

    setLines([]);
    setActiveLineKey(null);
    setCustomNote('');
    setTicketNumero('');
    setReferencia('');
    setCobrarOpen(false);
    if (result.mode === 'online' && result.pedido) {
      if (onOrderSubmitted) {
        onOrderSubmitted();
      } else {
        setCreatedPedido(result.pedido);
      }
    }
    setFeedback(
      result.mode === 'online'
        ? payment
          ? `Cobrado (${payment.totalFinal} Bs) y enviado a cocina`
          : 'Pedido enviado a cocina'
        : 'Sin señal: guardado en cola offline',
    );
    setTimeout(() => setFeedback(null), 2400);
  };

  const handleCancelEditing = () => {
    setLocalEditingPedido(null);
    onClearEditing?.();
    setLines([]);
    setActiveLineKey(null);
    setCustomNote('');
    setTicketNumero('');
    setReferencia(initialReferencia);
    setModalidad(initialModalidad);
  };

  const handleCancelarCreatedPedido = async () => {
    if (!createdPedido || cancellingOrder) return;
    const executeCancel = async () => {
      setCancellingOrder(true);
      try {
        await apiClient.patch(`/pedidos/${createdPedido.id}/cancelar`);
        setCreatedPedido(null);
        setFeedback('Pedido cancelado y stock restaurado');
        setTimeout(() => setFeedback(null), 2600);
      } catch (err: any) {
        Alert.alert(
          'No se pudo cancelar',
          err?.response?.data?.message || 'Error al cancelar el pedido.',
        );
      } finally {
        setCancellingOrder(false);
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('¿Seguro que deseas cancelar este pedido? Se devolverá el stock.')) {
        await executeCancel();
      }
      return;
    }

    Alert.alert(
      'Cancelar pedido',
      '¿Seguro que deseas cancelar este pedido? Se devolverá el stock.',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Sí, cancelar', style: 'destructive', onPress: () => void executeCancel() },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
    >
      {activeEditingPedido && (
        <View style={styles.editingBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.editingBannerText}>
              Editando pedido {activeEditingPedido.ticketNumero ? `#${activeEditingPedido.ticketNumero}` : ''}
              {activeEditingPedido.referencia ? ` • ${activeEditingPedido.referencia}` : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.editingCancelBtn} onPress={handleCancelEditing}>
            <Text style={styles.editingCancelText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      )}

      {(!isOnline || pendingOfflineCount > 0) && (
        <TouchableOpacity style={styles.offlineBanner} onPress={syncOfflineQueue}>
          <Ionicons name="cloud-offline-outline" size={16} color={COLORS.warning} />
          <Text style={styles.offlineBannerText}>
            {isOnline
              ? `Sincronizando ${pendingOfflineCount} pedido(s)... (Tocar para reintentar)`
              : `Sin conexión — ${pendingOfflineCount} guardado(s) localmente`}
          </Text>
        </TouchableOpacity>
      )}

      {lastReadyAlert && (
        <TouchableOpacity style={styles.readyBanner} onPress={clearReadyAlert}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <Text style={styles.readyBannerText}>
            {lastReadyAlert} (Tocar para ocultar)
          </Text>
        </TouchableOpacity>
      )}

      {feedback && (
        <View style={styles.feedbackBanner}>
          <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ModalidadTabs
          usuarioRol={usuarioRol}
          modalidad={modalidad}
          ticketNumero={ticketNumero}
          referencia={referencia}
          mesas={mesas}
          caseras={caseras}
          onSelectModalidad={setModalidad}
          onChangeTicketNumero={setTicketNumero}
          onChangeReferencia={setReferencia}
        />

        <PlatoSelectorGrid
          sopas={sopasDisponibles}
          segundos={segundosDisponibles}
          modalidad={modalidad}
          sopaCounts={sopaCounts}
          segundoCounts={segundoCounts}
          onIncrementSopa={(p) => incrementPlato(p, 'SOPA')}
          onDecrementSopa={(id) => decrementPlato(id, 'SOPA')}
          onIncrementSegundo={(p) => incrementPlato(p, 'SEGUNDO')}
          onDecrementSegundo={(id) => decrementPlato(id, 'SEGUNDO')}
        />

        {/* Detalle y guarnición por plato seleccionado */}
        {lines.length > 0 && (
          <View style={styles.configCard}>
            <View style={styles.configHeader}>
              <Text style={styles.configTitle}>
                Toca un plato para elegir guarnición / detalle
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setLines([]);
                  setActiveLineKey(null);
                }}
              >
                <Text style={styles.clearText}>Limpiar</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.linesList}>
              {lines.map((l) => {
                const isSelected = activeLine?.lineKey === l.lineKey;
                return (
                  <TouchableOpacity
                    key={l.lineKey}
                    style={[styles.lineRow, isSelected && styles.lineRowActive]}
                    onPress={() => setActiveLineKey(l.lineKey)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.lineQty}>
                      <Text style={styles.lineQtyText}>x{l.cantidad}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lineName}>
                        {l.nombre}
                        {l.tipo === 'SEGUNDO' && l.presa ? ` • ${l.presa}` : ''}
                        {l.tipo === 'SEGUNDO'
                          ? ` • ${l.guarnicion ? l.guarnicion.toLowerCase() : 'normal'}`
                          : ''}
                        {modalidad !== 'LLEVAR' && l.paraLlevar ? ' • PARA LLEVAR' : ''}
                      </Text>
                      {l.notas.length > 0 && (
                        <Text style={styles.lineNotas}>{l.notas.join(' • ')}</Text>
                      )}
                    </View>

                    {l.cantidad > 1 && (
                      <TouchableOpacity
                        style={styles.splitBtn}
                        onPress={() => splitLine(l.lineKey)}
                      >
                        <Text style={styles.splitBtnText}>Dividir</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {activeLine &&
              activeLine.tipo === 'SEGUNDO' &&
              activeLine.plato.presas &&
              activeLine.plato.presas.length > 0 && (
                <View style={styles.guarnicionBox}>
                  <Text style={styles.subLabel}>
                    Presa para: {activeLine.nombre}
                  </Text>
                  <View style={styles.presasWrap}>
                    {activeLine.plato.presas.map((p) => {
                      const agotada = p.cantidad <= 0;
                      const active = activeLine.presa === p.nombre;
                      return (
                        <TouchableOpacity
                          key={p.nombre}
                          disabled={agotada}
                          style={[
                            styles.presaChip,
                            active && styles.presaChipActive,
                            agotada && styles.presaChipDisabled,
                          ]}
                          onPress={() =>
                            updateLinePresa(
                              activeLine.lineKey,
                              active ? null : p.nombre,
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.presaChipText,
                              active && styles.presaChipTextActive,
                              agotada && styles.presaChipTextDisabled,
                            ]}
                          >
                            {p.nombre} ({p.cantidad})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

            {activeLine && activeLine.tipo === 'SEGUNDO' && (
              <View style={styles.guarnicionBox}>
                <Text style={styles.subLabel}>
                  Guarnición para: {activeLine.nombre}
                </Text>
                <View style={styles.guarnicionRow}>
                  {GUARNICIONES.map((g) => {
                    const active = activeLine.guarnicion === g.key;
                    return (
                      <TouchableOpacity
                        key={g.label}
                        style={[
                          styles.guarnicionBtn,
                          active && styles.guarnicionBtnActive,
                        ]}
                        onPress={() =>
                          updateLineGuarnicion(activeLine.lineKey, g.key)
                        }
                      >
                        <Text
                          style={[
                            styles.guarnicionText,
                            active && styles.guarnicionTextActive,
                          ]}
                        >
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {activeLine && modalidad !== 'LLEVAR' && (
              <View style={styles.guarnicionBox}>
                <Text style={styles.subLabel}>
                  Entrega de: {activeLine.nombre}
                </Text>
                <View style={styles.guarnicionRow}>
                  <TouchableOpacity
                    style={[
                      styles.guarnicionBtn,
                      !activeLine.paraLlevar && styles.guarnicionBtnActive,
                    ]}
                    onPress={() => {
                      if (activeLine.paraLlevar) toggleLineParaLlevar(activeLine.lineKey);
                    }}
                  >
                    <Text
                      style={[
                        styles.guarnicionText,
                        !activeLine.paraLlevar && styles.guarnicionTextActive,
                      ]}
                    >
                      En mesa
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.guarnicionBtn,
                      activeLine.paraLlevar && {
                        backgroundColor: '#4338CA',
                        borderColor: '#4338CA',
                      },
                    ]}
                    onPress={() => {
                      if (!activeLine.paraLlevar) toggleLineParaLlevar(activeLine.lineKey);
                    }}
                  >
                    <Text
                      style={[
                        styles.guarnicionText,
                        activeLine.paraLlevar && styles.guarnicionTextActive,
                      ]}
                    >
                      Para llevar
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {activeLine && (
              <NotasChips
                selectedNotas={activeLine.notas}
                onToggleNota={(nota) => toggleLineNota(activeLine.lineKey, nota)}
                customNote={customNote}
                onChangeCustomNote={setCustomNote}
                onAddCustomNote={() => addCustomNotaToLine(activeLine.lineKey)}
              />
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom CTA Bar con deducción automática y total */}
      <View style={styles.footer}>
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>
            {vendedorNombre ? `${vendedorNombre} • ` : ''}
            {modalidad}
            {totalCalculado > 0 ? ` • ${totalCalculado} Bs` : ''}
          </Text>
          <Text style={styles.summaryValue} numberOfLines={2}>
            {deductionSummary.label}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.cobrarBtn,
            (sending || savingEdit || lines.length === 0) && styles.sendBtnMuted,
          ]}
          onPress={() => {
            if (lines.length === 0) {
              Alert.alert('Falta seleccionar', 'Elige al menos una sopa o un segundo.');
              return;
            }
            setCobrarOpen(true);
          }}
          disabled={sending || savingEdit}
          activeOpacity={0.85}
        >
          <Ionicons name="cash-outline" size={17} color={COLORS.primaryDark} />
          <Text style={styles.cobrarBtnText}>Cobrar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sendBtn,
            (sending || savingEdit || lines.length === 0) && styles.sendBtnMuted,
          ]}
          onPress={() => handleEnviar()}
          disabled={sending || savingEdit}
          activeOpacity={0.85}
        >
          <Text style={styles.sendBtnText}>
            {sending || savingEdit
              ? '...'
              : activeEditingPedido
                ? 'Guardar'
                : deductionSummary.totalPlatos > 0
                  ? `Enviar (${deductionSummary.totalPlatos})`
                  : 'Enviar'}
          </Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <CobrarModal
        visible={cobrarOpen}
        totalCalculado={totalCalculado}
        breakdown={breakdown}
        confirmLabel={activeEditingPedido ? 'Cobrar y Guardar' : 'Cobrar y Enviar'}
        onClose={() => setCobrarOpen(false)}
        onConfirm={(payment) => handleEnviar(payment)}
      />

      <Modal
        visible={Boolean(createdPedido)}
        transparent
        animationType="fade"
        onRequestClose={() => setCreatedPedido(null)}
      >
        <View style={styles.summaryOverlay}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <View style={styles.summaryCheckCircle}>
                <Ionicons name="checkmark" size={22} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>Pedido Registrado</Text>
                <Text style={styles.summarySub}>
                  {createdPedido?.ticketNumero ? `Ticket #${createdPedido.ticketNumero}` : 'Sin ticket'}
                  {createdPedido?.modalidad ? ` • ${createdPedido.modalidad}` : ''}
                  {createdPedido?.referencia ? ` • ${createdPedido.referencia}` : ''}
                </Text>
              </View>
              <Text style={styles.summaryTotalBadge}>
                {createdPedido ? `${createdPedido.totalFinal ?? createdPedido.totalCalculado} Bs` : ''}
              </Text>
            </View>

            <ScrollView style={styles.summaryItemsList} showsVerticalScrollIndicator={false}>
              {(createdPedido?.items ?? []).map((item, idx) => {
                const nombre =
                  [item.sopaNombre, item.segundoNombre].filter(Boolean).join(' + ') || 'Plato';
                return (
                  <View key={`${item.id}-${idx}`} style={styles.summaryItemRow}>
                    <Text style={styles.summaryItemQty}>{item.cantidad}x</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.summaryItemName}>{nombre}</Text>
                      {(item.presa || item.guarnicion || (item.notas && item.notas.length > 0)) && (
                        <Text style={styles.summaryItemMeta}>
                          {[item.presa, item.guarnicion, ...(item.notas ?? [])]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.summaryActions}>
              <TouchableOpacity
                style={styles.summaryEditBtn}
                onPress={() => {
                  if (!createdPedido) return;
                  const target = createdPedido;
                  setCreatedPedido(null);
                  setLocalEditingPedido(target);
                  loadPedidoIntoForm(target);
                }}
                disabled={cancellingOrder}
              >
                <Ionicons name="create-outline" size={16} color={COLORS.primaryDark} />
                <Text style={styles.summaryEditText}>Editar pedido</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.summaryCancelOrderBtn}
                onPress={handleCancelarCreatedPedido}
                disabled={cancellingOrder}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                <Text style={styles.summaryCancelOrderText}>
                  {cancellingOrder ? 'Cancelando...' : 'Cancelar pedido'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.summaryDoneBtn}
              onPress={() => setCreatedPedido(null)}
              disabled={cancellingOrder}
            >
              <Text style={styles.summaryDoneText}>Nuevo pedido / Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.warningBorder,
  },
  offlineBannerText: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '700',
  },
  readyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.successSoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.successBorder,
  },
  readyBannerText: {
    color: '#166534',
    fontSize: 13,
    fontWeight: '800',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.text,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  feedbackText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
  },
  configCard: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  configHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  configTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  linesList: {
    gap: 6,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  lineRowActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  lineQty: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lineQtyText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  lineName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  lineNotas: {
    fontSize: 11,
    color: COLORS.primaryDark,
    marginTop: 2,
    fontWeight: '600',
  },
  splitBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  splitBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  guarnicionBox: {
    gap: 8,
    paddingTop: 4,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  guarnicionRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  guarnicionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  guarnicionBtnActive: {
    backgroundColor: COLORS.primary,
  },
  guarnicionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  guarnicionTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  presasWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presaChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  presaChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  presaChipDisabled: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
    opacity: 0.55,
  },
  presaChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  presaChipTextActive: {
    color: '#FFFFFF',
  },
  presaChipTextDisabled: {
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  summaryCol: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 1,
  },
  cobrarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  cobrarBtnText: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 999,
    ...SOFT_SHADOW,
  },
  sendBtnMuted: {
    opacity: 0.65,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  editingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  editingBannerText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  editingCancelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  editingCancelText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  summaryOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  summaryCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 14,
    ...CARD_SHADOW,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryCheckCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  summarySub: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryTotalBadge: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  summaryItemsList: {
    maxHeight: 240,
    backgroundColor: '#FAF8F5',
    borderRadius: 14,
    padding: 12,
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  summaryItemQty: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primaryDark,
    minWidth: 26,
  },
  summaryItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryItemMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryActions: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 14,
    paddingVertical: 11,
  },
  summaryEditText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  summaryCancelOrderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 11,
  },
  summaryCancelOrderText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.danger,
  },
  summaryDoneBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  summaryDoneText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
