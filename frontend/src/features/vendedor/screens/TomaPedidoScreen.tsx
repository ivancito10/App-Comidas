import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
  Plato,
  Referencia,
} from '../../../types/pedido.types';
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
}

interface TomaPedidoScreenProps {
  mesas: Referencia[];
  caseras: Referencia[];
  vendedorNombre?: string | null;
  initialModalidad?: ModalidadPedido;
  initialReferencia?: string;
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
  initialModalidad = 'MESA',
  initialReferencia = '',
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

  useEffect(() => {
    setModalidad(initialModalidad);
    setReferencia(initialReferencia);
  }, [initialModalidad, initialReferencia]);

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
      ),
    [lines],
  );
  const totalCalculado = breakdown.total;

  const handleEnviar = async (payment?: {
    totalFinal: number;
    montoPagado: number | null;
    cambio: number | null;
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
      };
    });

    const result = await enviarPedido({
      modalidad,
      ticketNumero: ticketNumero.trim() || null,
      referencia: referencia.trim() || null,
      vendedorNombre: vendedorNombre || null,
      totalCalculado,
      totalFinal: payment ? payment.totalFinal : totalCalculado,
      montoPagado: payment ? payment.montoPagado : null,
      cambio: payment ? payment.cambio : null,
      pagado: Boolean(payment),
      items: finalItems,
    });

    setLines([]);
    setActiveLineKey(null);
    setCustomNote('');
    setTicketNumero('');
    setReferencia('');
    setCobrarOpen(false);
    setFeedback(
      result.mode === 'online'
        ? payment
          ? `Cobrado (${payment.totalFinal} Bs) y enviado a cocina`
          : 'Pedido enviado a cocina'
        : 'Sin señal: guardado en cola offline',
    );
    setTimeout(() => setFeedback(null), 2400);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
    >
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
            (sending || lines.length === 0) && styles.sendBtnMuted,
          ]}
          onPress={() => {
            if (lines.length === 0) {
              Alert.alert('Falta seleccionar', 'Elige al menos una sopa o un segundo.');
              return;
            }
            setCobrarOpen(true);
          }}
          disabled={sending}
          activeOpacity={0.85}
        >
          <Ionicons name="cash-outline" size={17} color={COLORS.primaryDark} />
          <Text style={styles.cobrarBtnText}>Cobrar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sendBtn,
            (sending || lines.length === 0) && styles.sendBtnMuted,
          ]}
          onPress={() => handleEnviar()}
          disabled={sending}
          activeOpacity={0.85}
        >
          <Text style={styles.sendBtnText}>
            {sending
              ? '...'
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
        confirmLabel="Cobrar y Enviar"
        onClose={() => setCobrarOpen(false)}
        onConfirm={(payment) => handleEnviar(payment)}
      />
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
});
