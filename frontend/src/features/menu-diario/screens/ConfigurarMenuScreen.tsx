import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../../../core/api/axios.client';
import { Plato, PresaStock, TipoPlato } from '../../../types/pedido.types';
import { PlatoSwitchItem } from '../components/PlatoSwitchItem';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../../../theme/theme';

const PRESET_PRESAS = ['Ala', 'Entrepierna', 'Pecho', 'Pierna'];

export const ConfigurarMenuScreen: React.FC = () => {
  const [catalogo, setCatalogo] = useState<Plato[]>([]);
  const [loading, setLoading] = useState(true);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState<TipoPlato>('SEGUNDO');
  const [precioAlmuerzo, setPrecioAlmuerzo] = useState('15');
  const [precioSuelto, setPrecioSuelto] = useState('12');
  const [precioAlmuerzoFeria, setPrecioAlmuerzoFeria] = useState('');
  const [precioSueltoFeria, setPrecioSueltoFeria] = useState('');
  const [nuevaCantidad, setNuevaCantidad] = useState('');

  // Modal edición completa
  const [editingPlato, setEditingPlato] = useState<Plato | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editTipo, setEditTipo] = useState<TipoPlato>('SEGUNDO');
  const [editPrecioAlmuerzo, setEditPrecioAlmuerzo] = useState('15');
  const [editPrecioSuelto, setEditPrecioSuelto] = useState('12');
  const [editPrecioAlmuerzoFeria, setEditPrecioAlmuerzoFeria] = useState('');
  const [editPrecioSueltoFeria, setEditPrecioSueltoFeria] = useState('');
  const [editCantidad, setEditCantidad] = useState('');
  const [editPresas, setEditPresas] = useState<PresaStock[]>([]);
  const [newPresaNombre, setNewPresaNombre] = useState('');
  const [newPresaCantidad, setNewPresaCantidad] = useState('10');

  const fetchCatalogo = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<Plato[]>('/menu/catalogo');
      setCatalogo(data);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el catálogo de platos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogo();
  }, [fetchCatalogo]);

  const handleSelectTipo = (t: TipoPlato) => {
    setNuevoTipo(t);
    if (t === 'SOPA') {
      setPrecioSuelto('6');
    } else {
      setPrecioAlmuerzo('15');
      setPrecioSuelto('12');
    }
  };

  const handleToggleActivo = async (id: string, activoHoy: boolean) => {
    try {
      const { data } = await apiClient.patch<Plato>(`/menu/${id}/activo`, {
        activoHoy,
      });
      setCatalogo((prev) => prev.map((p) => (p.id === id ? data : p)));
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el estado del plato.');
    }
  };

  const handleToggleAgotado = async (id: string, agotado: boolean) => {
    try {
      const { data } = await apiClient.patch<Plato>(`/menu/${id}/agotado`, {
        agotado,
      });
      setCatalogo((prev) => prev.map((p) => (p.id === id ? data : p)));
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el stock del plato.');
    }
  };

  const openEditModal = (plato: Plato) => {
    setEditingPlato(plato);
    setEditNombre(plato.nombre);
    setEditTipo(plato.tipo);
    setEditPrecioAlmuerzo(String(plato.precioAlmuerzo ?? 15));
    setEditPrecioSuelto(
      String(plato.precioSuelto ?? (plato.tipo === 'SOPA' ? 6 : 12)),
    );
    setEditPrecioAlmuerzoFeria(
      plato.precioAlmuerzoFeria !== null && plato.precioAlmuerzoFeria !== undefined
        ? String(plato.precioAlmuerzoFeria)
        : '',
    );
    setEditPrecioSueltoFeria(
      plato.precioSueltoFeria !== null && plato.precioSueltoFeria !== undefined
        ? String(plato.precioSueltoFeria)
        : '',
    );
    setEditCantidad(
      plato.cantidadDisponible !== null && plato.cantidadDisponible !== undefined
        ? String(plato.cantidadDisponible)
        : '',
    );
    setEditPresas(plato.presas ? plato.presas.map((p) => ({ ...p })) : []);
    setNewPresaNombre('');
    setNewPresaCantidad('10');
  };

  const handleAddPresa = (presetNombre?: string) => {
    const nombre = (presetNombre ?? newPresaNombre).trim();
    if (!nombre) return;
    const cantidad = Math.max(0, Number(newPresaCantidad) || 0);
    setEditPresas((prev) => {
      const idx = prev.findIndex(
        (p) => p.nombre.toLowerCase() === nombre.toLowerCase(),
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], cantidad: next[idx].cantidad + cantidad };
        return next;
      }
      return [...prev, { nombre, cantidad }];
    });
    if (!presetNombre) setNewPresaNombre('');
  };

  const handleUpdatePresaQty = (index: number, delta: number) => {
    setEditPresas((prev) =>
      prev.map((p, i) =>
        i === index ? { ...p, cantidad: Math.max(0, p.cantidad + delta) } : p,
      ),
    );
  };

  const handleRemovePresa = (index: number) => {
    setEditPresas((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveEdit = async () => {
    if (!editingPlato) return;
    const nombre = editNombre.trim();
    if (!nombre) {
      Alert.alert('Nombre requerido', 'El plato debe tener un nombre.');
      return;
    }

    try {
      const parsedQty =
        editCantidad.trim() === ''
          ? null
          : Math.max(0, Math.floor(Number(editCantidad) || 0));

      const { data } = await apiClient.patch<Plato>(
        `/menu/${editingPlato.id}`,
        {
          nombre,
          tipo: editTipo,
          precioAlmuerzo: editTipo === 'SOPA' ? 0 : Number(editPrecioAlmuerzo) || 0,
          precioSuelto: Number(editPrecioSuelto) || 0,
          precioAlmuerzoFeria:
            editTipo === 'SOPA' || editPrecioAlmuerzoFeria.trim() === ''
              ? null
              : Number(editPrecioAlmuerzoFeria) || 0,
          precioSueltoFeria:
            editPrecioSueltoFeria.trim() === ''
              ? null
              : Number(editPrecioSueltoFeria) || 0,
          cantidadDisponible: parsedQty,
          presas: editTipo === 'SEGUNDO' ? editPresas : [],
        },
      );
      setCatalogo((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      setEditingPlato(null);
    } catch {
      Alert.alert('Error', 'No se pudo guardar la edición del plato.');
    }
  };

  const handleCrearPlato = async () => {
    const nombre = nuevoNombre.trim();
    if (!nombre) return;
    try {
      const parsedQty =
        nuevaCantidad.trim() === ''
          ? null
          : Math.max(0, Math.floor(Number(nuevaCantidad) || 0));

      const { data } = await apiClient.post<Plato>('/menu/platos', {
        nombre,
        tipo: nuevoTipo,
        activoHoy: true,
        precioAlmuerzo: nuevoTipo === 'SOPA' ? 0 : Number(precioAlmuerzo) || 15,
        precioSuelto: Number(precioSuelto) || (nuevoTipo === 'SOPA' ? 6 : 12),
        precioAlmuerzoFeria:
          nuevoTipo === 'SOPA' || precioAlmuerzoFeria.trim() === ''
            ? null
            : Number(precioAlmuerzoFeria) || 0,
        precioSueltoFeria:
          precioSueltoFeria.trim() === '' ? null : Number(precioSueltoFeria) || 0,
        cantidadDisponible: parsedQty,
      });
      setCatalogo((prev) => [...prev, data]);
      setNuevoNombre('');
      setPrecioAlmuerzoFeria('');
      setPrecioSueltoFeria('');
      setNuevaCantidad('');
    } catch {
      Alert.alert('Error', 'No se pudo agregar el plato.');
    }
  };

  const handleCargarTipico = async () => {
    try {
      const { data } = await apiClient.post<Plato[]>('/menu/cargar-tipico');
      setCatalogo(data);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el menú típico.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
    >
      <View style={styles.addCard}>
        <View style={styles.headerRow}>
          <Text style={styles.addTitle}>Agregar plato al catálogo</Text>
          <TouchableOpacity
            style={styles.seedBtn}
            onPress={handleCargarTipico}
            activeOpacity={0.8}
          >
            <Ionicons name="sparkles-outline" size={14} color={COLORS.primaryDark} />
            <Text style={styles.seedBtnText}>Cargar menú típico</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            value={nuevoNombre}
            onChangeText={setNuevoNombre}
            placeholder="Ej. Milanesa de Carne / Chicharrón"
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity
            style={styles.addBtn}
            onPress={handleCrearPlato}
            activeOpacity={0.82}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.tipoRow}>
          {(['SOPA', 'SEGUNDO'] as TipoPlato[]).map((t) => {
            const active = nuevoTipo === t;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.tipoBtn, active && styles.tipoBtnActive]}
                onPress={() => handleSelectTipo(t)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tipoText, active && styles.tipoTextActive]}>
                  {t === 'SOPA' ? 'Sopa' : 'Segundo'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.priceInputsRow}>
          {nuevoTipo === 'SEGUNDO' && (
            <View style={styles.priceField}>
              <Text style={styles.priceLabel}>Mesa/Llevar C/sopa</Text>
              <TextInput
                style={styles.priceInput}
                value={precioAlmuerzo}
                onChangeText={setPrecioAlmuerzo}
                keyboardType="numeric"
                placeholder="15"
              />
            </View>
          )}
          <View style={styles.priceField}>
            <Text style={styles.priceLabel}>
              {nuevoTipo === 'SOPA' ? 'Mesa/Llevar Suelta' : 'Mesa/Llevar Suelto'}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={precioSuelto}
              onChangeText={setPrecioSuelto}
              keyboardType="numeric"
              placeholder={nuevoTipo === 'SOPA' ? '6' : '12'}
            />
          </View>
          <View style={styles.priceField}>
            <Text style={styles.priceLabel}>Stock (vacío = ∞)</Text>
            <TextInput
              style={styles.priceInput}
              value={nuevaCantidad}
              onChangeText={setNuevaCantidad}
              keyboardType="numeric"
              placeholder="Ilimitado"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>

        <View style={styles.priceInputsRow}>
          {nuevoTipo === 'SEGUNDO' && (
            <View style={styles.priceField}>
              <Text style={styles.priceLabel}>Feria C/sopa (opcional)</Text>
              <TextInput
                style={styles.priceInput}
                value={precioAlmuerzoFeria}
                onChangeText={setPrecioAlmuerzoFeria}
                keyboardType="numeric"
                placeholder={precioAlmuerzo || '15'}
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          )}
          <View style={styles.priceField}>
            <Text style={styles.priceLabel}>
              {nuevoTipo === 'SOPA' ? 'Feria Suelta (opcional)' : 'Feria Suelto (opcional)'}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={precioSueltoFeria}
              onChangeText={setPrecioSueltoFeria}
              keyboardType="numeric"
              placeholder={precioSuelto || (nuevoTipo === 'SOPA' ? '6' : '12')}
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>
      </View>

      <FlatList
        data={catalogo}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchCatalogo}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <PlatoSwitchItem
            plato={item}
            onToggleActivo={handleToggleActivo}
            onToggleAgotado={handleToggleAgotado}
            onEdit={openEditModal}
          />
        )}
      />

      {/* Modal edición completa + presas */}
      <Modal
        visible={Boolean(editingPlato)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingPlato(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Plato</Text>
              <TouchableOpacity onPress={() => setEditingPlato(null)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              <Text style={styles.priceLabel}>Nombre del plato</Text>
              <TextInput
                style={styles.modalInput}
                value={editNombre}
                onChangeText={setEditNombre}
              />

              <Text style={styles.priceLabel}>Tipo</Text>
              <View style={styles.tipoRow}>
                {(['SOPA', 'SEGUNDO'] as TipoPlato[]).map((t) => {
                  const active = editTipo === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.tipoBtn, active && styles.tipoBtnActive]}
                      onPress={() => setEditTipo(t)}
                    >
                      <Text
                        style={[styles.tipoText, active && styles.tipoTextActive]}
                      >
                        {t === 'SOPA' ? 'Sopa' : 'Segundo'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.priceInputsRow}>
                {editTipo === 'SEGUNDO' && (
                  <View style={styles.priceField}>
                    <Text style={styles.priceLabel}>Mesa/Llevar C/sopa (Bs)</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={editPrecioAlmuerzo}
                      onChangeText={setEditPrecioAlmuerzo}
                      keyboardType="numeric"
                    />
                  </View>
                )}
                <View style={styles.priceField}>
                  <Text style={styles.priceLabel}>
                    {editTipo === 'SOPA' ? 'Mesa/Llevar Suelta (Bs)' : 'Mesa/Llevar Suelto (Bs)'}
                  </Text>
                  <TextInput
                    style={styles.priceInput}
                    value={editPrecioSuelto}
                    onChangeText={setEditPrecioSuelto}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.priceInputsRow}>
                {editTipo === 'SEGUNDO' && (
                  <View style={styles.priceField}>
                    <Text style={styles.priceLabel}>Feria C/sopa (Bs)</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={editPrecioAlmuerzoFeria}
                      onChangeText={setEditPrecioAlmuerzoFeria}
                      keyboardType="numeric"
                      placeholder="Igual a Mesa"
                      placeholderTextColor={COLORS.textMuted}
                    />
                  </View>
                )}
                <View style={styles.priceField}>
                  <Text style={styles.priceLabel}>
                    {editTipo === 'SOPA' ? 'Feria Suelta (Bs)' : 'Feria Suelto (Bs)'}
                  </Text>
                  <TextInput
                    style={styles.priceInput}
                    value={editPrecioSueltoFeria}
                    onChangeText={setEditPrecioSueltoFeria}
                    keyboardType="numeric"
                    placeholder="Igual a Mesa"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.priceLabel}>
                Cantidad disponible (vacío = ilimitado)
              </Text>
              <TextInput
                style={styles.modalInput}
                value={editCantidad}
                onChangeText={setEditCantidad}
                keyboardType="numeric"
                placeholder="Ilimitado"
                placeholderTextColor={COLORS.textMuted}
              />

              {editTipo === 'SEGUNDO' && (
                <View style={styles.presasSection}>
                  <Text style={styles.presasSectionTitle}>
                    Presas con stock finito (opcional)
                  </Text>

                  <View style={styles.presetPresasRow}>
                    {PRESET_PRESAS.map((preset) => (
                      <TouchableOpacity
                        key={preset}
                        style={styles.presetChip}
                        onPress={() => handleAddPresa(preset)}
                      >
                        <Text style={styles.presetChipText}>+ {preset}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={styles.addPresaRow}>
                    <TextInput
                      style={[styles.priceInput, { flex: 1 }]}
                      value={newPresaNombre}
                      onChangeText={setNewPresaNombre}
                      placeholder="Nombre presa"
                      placeholderTextColor={COLORS.textMuted}
                    />
                    <TextInput
                      style={[styles.priceInput, { width: 64, textAlign: 'center' }]}
                      value={newPresaCantidad}
                      onChangeText={setNewPresaCantidad}
                      keyboardType="numeric"
                      placeholder="Cant"
                    />
                    <TouchableOpacity
                      style={styles.addPresaBtn}
                      onPress={() => handleAddPresa()}
                    >
                      <Ionicons name="add" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  {editPresas.map((p, idx) => (
                    <View key={`${p.nombre}-${idx}`} style={styles.presaItemRow}>
                      <Text style={styles.presaItemName}>{p.nombre}</Text>
                      <View style={styles.presaStepper}>
                        <TouchableOpacity
                          style={styles.presaStepBtn}
                          onPress={() => handleUpdatePresaQty(idx, -1)}
                        >
                          <Ionicons name="remove" size={14} color={COLORS.text} />
                        </TouchableOpacity>
                        <Text style={styles.presaQtyVal}>{p.cantidad}</Text>
                        <TouchableOpacity
                          style={[
                            styles.presaStepBtn,
                            { backgroundColor: COLORS.primary },
                          ]}
                          onPress={() => handleUpdatePresaQty(idx, 1)}
                        >
                          <Ionicons name="add" size={14} color="#FFFFFF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.presaDelBtn}
                          onPress={() => handleRemovePresa(idx)}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={15}
                            color={COLORS.danger}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setEditingPlato(null)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSaveEdit}>
                <Text style={styles.modalSaveText}>Guardar cambios</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  addCard: {
    backgroundColor: COLORS.surface,
    margin: 14,
    marginBottom: 4,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 10,
    ...CARD_SHADOW,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  addTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  seedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  seedBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    width: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipoRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  tipoBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  tipoBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tipoText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tipoTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  priceInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  priceField: {
    flex: 1,
    gap: 4,
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  priceInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  listContent: {
    padding: 14,
    paddingBottom: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    ...CARD_SHADOW,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  modalScroll: {
    gap: 10,
    paddingBottom: 8,
  },
  modalInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  presasSection: {
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  presasSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  presetPresasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  addPresaRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addPresaBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presaItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  presaItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  presaStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presaStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presaQtyVal: {
    minWidth: 22,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  presaDelBtn: {
    padding: 4,
    marginLeft: 4,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 6,
  },
  modalCancel: {
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalSave: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    ...SOFT_SHADOW,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
