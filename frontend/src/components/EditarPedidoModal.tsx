import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../core/api/axios.client';
import {
  Guarnicion,
  ModalidadPedido,
  Pedido,
  Plato,
  Referencia,
  UsuarioRol,
} from '../types/pedido.types';
import { calculateOrderBreakdown } from '../utils/pricing';
import { CARD_SHADOW, COLORS } from '../theme/theme';

interface EditLine {
  lineKey: string;
  tipo: 'SOPA' | 'SEGUNDO';
  platoId: string;
  plato: Plato;
  guarnicion: Guarnicion | null;
  presa: string | null;
  notas: string[];
  cantidad: number;
  paraLlevar: boolean;
}

interface EditarPedidoModalProps {
  visible: boolean;
  pedido: Pedido | null;
  mesas: Referencia[];
  caseras: Referencia[];
  usuarioRol?: UsuarioRol;
  onClose: () => void;
  onSaved?: (updated: Pedido) => void;
}

const GUARNICIONES: Array<{ key: Guarnicion | null; label: string }> = [
  { key: null, label: 'Normal' },
  { key: 'ARROZ', label: 'Arroz' },
  { key: 'FIDEO', label: 'Fideo' },
  { key: 'MIXTO', label: 'Mixto' },
];

const MODALIDADES: Array<{ key: ModalidadPedido; label: string }> = [
  { key: 'MESA', label: 'Mesa' },
  { key: 'LLEVAR', label: 'Para llevar' },
  { key: 'FERIA', label: 'Feria' },
];

export const EditarPedidoModal: React.FC<EditarPedidoModalProps> = ({
  visible,
  pedido,
  mesas,
  caseras,
  usuarioRol,
  onClose,
  onSaved,
}) => {
  const [menuHoy, setMenuHoy] = useState<Plato[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalidad, setModalidad] = useState<ModalidadPedido>('MESA');
  const [ticketNumero, setTicketNumero] = useState('');
  const [referencia, setReferencia] = useState('');
  const [lines, setLines] = useState<EditLine[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [activeLineKey, setActiveLineKey] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoadingMenu(true);
    apiClient
      .get<Plato[]>('/menu/hoy')
      .then(({ data }) => {
        if (Array.isArray(data)) setMenuHoy(data);
      })
      .catch(() => {})
      .finally(() => setLoadingMenu(false));
  }, [visible]);

  useEffect(() => {
    if (!visible || !pedido) return;
    setModalidad(pedido.modalidad);
    setTicketNumero(pedido.ticketNumero ?? '');
    setReferencia(pedido.referencia ?? '');

    const loaded: EditLine[] = [];
    pedido.items.forEach((item, idx) => {
      if (item.sopaId) {
        const found = menuHoy.find((p) => p.id === item.sopaId);
        const plato: Plato = found ?? {
          id: item.sopaId,
          nombre: item.sopaNombre ?? 'Sopa',
          tipo: 'SOPA',
          precioAlmuerzo: 6,
          precioSuelto: 6,
          activoHoy: true,
          agotado: false,
        };
        loaded.push({
          lineKey: `sopa-${item.id ?? idx}-${idx}`,
          tipo: 'SOPA',
          platoId: plato.id,
          plato,
          guarnicion: null,
          presa: null,
          notas: [...(item.notas ?? [])],
          cantidad: item.cantidad,
          paraLlevar: Boolean(item.paraLlevar),
        });
      }
      if (item.segundoId) {
        const found = menuHoy.find((p) => p.id === item.segundoId);
        const plato: Plato = found ?? {
          id: item.segundoId,
          nombre: item.segundoNombre ?? 'Segundo',
          tipo: 'SEGUNDO',
          precioAlmuerzo: 15,
          precioSuelto: 12,
          activoHoy: true,
          agotado: false,
        };
        loaded.push({
          lineKey: `seg-${item.id ?? idx}-${idx}`,
          tipo: 'SEGUNDO',
          platoId: plato.id,
          plato,
          guarnicion: item.guarnicion ?? null,
          presa: item.presa ?? null,
          notas: [...(item.notas ?? [])],
          cantidad: item.cantidad,
          paraLlevar: Boolean(item.paraLlevar),
        });
      }
    });

    setLines(loaded);
    setActiveLineKey(loaded[0]?.lineKey ?? null);
    setNoteInput('');
  }, [visible, pedido]);

  // Enrich loaded lines once menuHoy finishes loading
  useEffect(() => {
    if (!visible || menuHoy.length === 0) return;
    setLines((prev) =>
      prev.map((l) => {
        const found = menuHoy.find((p) => p.id === l.platoId);
        return found ? { ...l, plato: found } : l;
      }),
    );
  }, [visible, menuHoy]);

  const sopas = useMemo(
    () => menuHoy.filter((p) => p.tipo === 'SOPA' && !p.agotado),
    [menuHoy],
  );
  const segundos = useMemo(
    () => menuHoy.filter((p) => p.tipo === 'SEGUNDO' && !p.agotado),
    [menuHoy],
  );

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

  const allowedModalidades = useMemo(() => {
    if (usuarioRol === 'FERIA') {
      return MODALIDADES.filter((m) => m.key === 'FERIA');
    }
    return MODALIDADES;
  }, [usuarioRol]);

  const refsSugeridas = modalidad === 'FERIA' ? caseras : modalidad === 'MESA' ? mesas : [];

  const handleAddPlato = (plato: Plato) => {
    const existingIdx = lines.findIndex(
      (l) => l.tipo === plato.tipo && l.platoId === plato.id && l.notas.length === 0,
    );
    if (existingIdx >= 0) {
      setLines((prev) =>
        prev.map((l, idx) =>
          idx === existingIdx ? { ...l, cantidad: l.cantidad + 1 } : l,
        ),
      );
      return;
    }
    const lineKey = `add-${plato.tipo}-${plato.id}-${Date.now()}`;
    const next: EditLine = {
      lineKey,
      tipo: plato.tipo,
      platoId: plato.id,
      plato,
      guarnicion: null,
      presa: plato.presas && plato.presas.length > 0 ? plato.presas[0].nombre : null,
      notas: [],
      cantidad: 1,
      paraLlevar: false,
    };
    setLines((prev) => [...prev, next]);
    setActiveLineKey(lineKey);
  };

  const changeQty = (lineKey: string, delta: number) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.lineKey === lineKey ? { ...l, cantidad: l.cantidad + delta } : l,
        )
        .filter((l) => l.cantidad > 0),
    );
  };

  const setGuarnicion = (lineKey: string, guarnicion: Guarnicion | null) => {
    setLines((prev) =>
      prev.map((l) => (l.lineKey === lineKey ? { ...l, guarnicion } : l)),
    );
  };

  const toggleParaLlevar = (lineKey: string) => {
    setLines((prev) =>
      prev.map((l) =>
        l.lineKey === lineKey ? { ...l, paraLlevar: !l.paraLlevar } : l,
      ),
    );
  };

  const addNota = (lineKey: string) => {
    const clean = noteInput.trim();
    if (!clean) return;
    setLines((prev) =>
      prev.map((l) =>
        l.lineKey === lineKey && !l.notas.includes(clean)
          ? { ...l, notas: [...l.notas, clean] }
          : l,
      ),
    );
    setNoteInput('');
  };

  const removeNota = (lineKey: string, nota: string) => {
    setLines((prev) =>
      prev.map((l) =>
        l.lineKey === lineKey
          ? { ...l, notas: l.notas.filter((n) => n !== nota) }
          : l,
      ),
    );
  };

  const handleSave = async () => {
    if (!pedido || saving) return;
    if (lines.length === 0) {
      Alert.alert('Sin platos', 'El pedido debe tener al menos un plato.');
      return;
    }
    setSaving(true);
    try {
      const items = lines.map((l) => ({
        sopaId: l.tipo === 'SOPA' ? l.platoId : null,
        segundoId: l.tipo === 'SEGUNDO' ? l.platoId : null,
        guarnicion: l.tipo === 'SEGUNDO' ? l.guarnicion : null,
        presa: l.tipo === 'SEGUNDO' ? l.presa : null,
        notas: l.notas,
        cantidad: l.cantidad,
        paraLlevar: modalidad === 'LLEVAR' ? false : l.paraLlevar,
      }));
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${pedido.id}`, {
        modalidad,
        ticketNumero: ticketNumero.trim() || null,
        referencia: referencia.trim() || null,
        totalCalculado: breakdown.total,
        totalFinal: pedido.pagado ? pedido.totalFinal : breakdown.total,
        items,
      });
      onSaved?.(data);
      onClose();
    } catch (err: any) {
      Alert.alert(
        'No se pudo guardar',
        err?.response?.data?.message || 'Error al actualizar el pedido.',
      );
    } finally {
      setSaving(false);
    }
  };

  const activeLine = lines.find((l) => l.lineKey === activeLineKey) ?? null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                Editar Pedido {pedido?.ticketNumero ? `${pedido.ticketNumero}` : ''}
              </Text>
              <Text style={styles.subtitle}>
                Modifica modalidad, referencia o platos sin salir de aquí
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Modalidad */}
            <Text style={styles.sectionLabel}>Modalidad</Text>
            <View style={styles.rowWrap}>
              {allowedModalidades.map((m) => {
                const active = modalidad === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setModalidad(m.key)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Ticket & Referencia */}
            <View style={styles.inputsRow}>
              <View style={{ width: 110 }}>
                <Text style={styles.sectionLabel}>Ticket #</Text>
                <TextInput
                  style={styles.input}
                  value={ticketNumero}
                  onChangeText={setTicketNumero}
                  placeholder="#12"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Referencia / Casero</Text>
                <TextInput
                  style={styles.input}
                  value={referencia}
                  onChangeText={setReferencia}
                  placeholder="Ej. Mesa 4, Envase..."
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </View>

            {refsSugeridas.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.refsScroll}
              >
                {refsSugeridas.map((r) => {
                  const active = referencia === r.nombre;
                  return (
                    <TouchableOpacity
                      key={r.id}
                      style={[styles.refChip, active && styles.chipActive]}
                      onPress={() => setReferencia(r.nombre)}
                    >
                      <Text style={[styles.refChipText, active && styles.chipTextActive]}>
                        {r.nombre}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Platos actuales */}
            <Text style={[styles.sectionLabel, { marginTop: 10 }]}>
              Platos del pedido ({lines.reduce((s, l) => s + l.cantidad, 0)})
            </Text>
            <View style={styles.linesBox}>
              {lines.map((line) => {
                const selected = activeLineKey === line.lineKey;
                return (
                  <TouchableOpacity
                    key={line.lineKey}
                    style={[styles.lineCard, selected && styles.lineCardSelected]}
                    onPress={() => setActiveLineKey(line.lineKey)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.lineTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lineName}>{line.plato.nombre}</Text>
                        <Text style={styles.lineMeta}>
                          {line.tipo === 'SOPA' ? 'Sopa' : 'Segundo'}
                          {line.guarnicion ? ` • ${line.guarnicion.toLowerCase()}` : ''}
                          {line.presa ? ` • ${line.presa}` : ''}
                        </Text>
                      </View>
                      <View style={styles.qtyControls}>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => changeQty(line.lineKey, -1)}
                        >
                          <Ionicons
                            name={line.cantidad === 1 ? 'trash-outline' : 'remove'}
                            size={15}
                            color={line.cantidad === 1 ? COLORS.danger : COLORS.text}
                          />
                        </TouchableOpacity>
                        <Text style={styles.qtyText}>{line.cantidad}</Text>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => changeQty(line.lineKey, 1)}
                        >
                          <Ionicons name="add" size={15} color={COLORS.text} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {modalidad !== 'LLEVAR' && (
                      <View style={styles.guarnRow}>
                        <TouchableOpacity
                          style={[
                            styles.smallChip,
                            line.paraLlevar && {
                              backgroundColor: '#4338CA',
                              borderColor: '#4338CA',
                            },
                          ]}
                          onPress={() => toggleParaLlevar(line.lineKey)}
                        >
                          <Text
                            style={[
                              styles.smallChipText,
                              line.paraLlevar && styles.chipTextActive,
                            ]}
                          >
                            {line.paraLlevar ? '✓ Para llevar' : 'Para llevar'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {line.tipo === 'SEGUNDO' && selected && (
                      <View style={styles.guarnRow}>
                        {GUARNICIONES.map((g) => {
                          const gActive = line.guarnicion === g.key;
                          return (
                            <TouchableOpacity
                              key={g.label}
                              style={[styles.smallChip, gActive && styles.chipActive]}
                              onPress={() => setGuarnicion(line.lineKey, g.key)}
                            >
                              <Text
                                style={[
                                  styles.smallChipText,
                                  gActive && styles.chipTextActive,
                                ]}
                              >
                                {g.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}

                    {line.notas.length > 0 && (
                      <View style={styles.notasRow}>
                        {line.notas.map((n) => (
                          <TouchableOpacity
                            key={n}
                            style={styles.notaTag}
                            onPress={() => removeNota(line.lineKey, n)}
                          >
                            <Text style={styles.notaText}>{n} ×</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {activeLine && (
              <View style={styles.noteInputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={noteInput}
                  onChangeText={setNoteInput}
                  placeholder={`Nota para ${activeLine.plato.nombre}...`}
                  placeholderTextColor={COLORS.textMuted}
                />
                <TouchableOpacity
                  style={styles.addNoteBtn}
                  onPress={() => addNota(activeLine.lineKey)}
                >
                  <Text style={styles.addNoteText}>+ Nota</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Agregar platos */}
            <Text style={[styles.sectionLabel, { marginTop: 12 }]}>
              Agregar plato del menú
            </Text>
            {loadingMenu ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 10 }} />
            ) : (
              <View style={styles.menuAddWrap}>
                {[...sopas, ...segundos].map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.menuAddChip}
                    onPress={() => handleAddPlato(p)}
                  >
                    <Ionicons
                      name={p.tipo === 'SOPA' ? 'cafe-outline' : 'restaurant-outline'}
                      size={13}
                      color={COLORS.primaryDark}
                    />
                    <Text style={styles.menuAddText}>{p.nombre}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <View>
              <Text style={styles.totalLabel}>Total recalculado</Text>
              <Text style={styles.totalValue}>{breakdown.total} Bs</Text>
            </View>
            <View style={styles.footerBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.65 }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  rowWrap: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FAF8F5',
  },
  refsScroll: {
    gap: 6,
    paddingVertical: 4,
  },
  refChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  refChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  linesBox: {
    gap: 8,
  },
  lineCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 10,
    backgroundColor: '#FAF8F5',
    gap: 8,
  },
  lineCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF7ED',
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lineName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  lineMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '900',
    minWidth: 18,
    textAlign: 'center',
    color: COLORS.text,
  },
  guarnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  smallChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  notasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  notaTag: {
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  notaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  noteInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  addNoteBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addNoteText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  menuAddWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingBottom: 12,
  },
  menuAddChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  menuAddText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
