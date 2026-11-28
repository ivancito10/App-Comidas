import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../../../core/api/axios.client';
import { Plato, TipoPlato } from '../../../types/pedido.types';
import { PlatoSwitchItem } from '../components/PlatoSwitchItem';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

export const ConfigurarMenuScreen: React.FC = () => {
  const [catalogo, setCatalogo] = useState<Plato[]>([]);
  const [loading, setLoading] = useState(true);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState<TipoPlato>('SEGUNDO');
  const [precioAlmuerzo, setPrecioAlmuerzo] = useState('15');
  const [precioSuelto, setPrecioSuelto] = useState('12');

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

  const handleUpdatePrecios = async (
    id: string,
    nextAlmuerzo: number,
    nextSuelto: number,
  ) => {
    try {
      const { data } = await apiClient.patch<Plato>(`/menu/${id}/precios`, {
        precioAlmuerzo: nextAlmuerzo,
        precioSuelto: nextSuelto,
      });
      setCatalogo((prev) => prev.map((p) => (p.id === id ? data : p)));
    } catch {
      Alert.alert('Error', 'No se pudieron actualizar los precios.');
    }
  };

  const handleCrearPlato = async () => {
    const nombre = nuevoNombre.trim();
    if (!nombre) return;
    try {
      const { data } = await apiClient.post<Plato>('/menu/platos', {
        nombre,
        tipo: nuevoTipo,
        activoHoy: true,
        precioAlmuerzo: nuevoTipo === 'SOPA' ? 0 : Number(precioAlmuerzo) || 15,
        precioSuelto: Number(precioSuelto) || (nuevoTipo === 'SOPA' ? 6 : 12),
      });
      setCatalogo((prev) => [...prev, data]);
      setNuevoNombre('');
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
    <View style={styles.root}>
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
              <Text style={styles.priceLabel}>Precio con sopa (Bs)</Text>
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
              {nuevoTipo === 'SOPA' ? 'Sopa suelta (Bs)' : 'Segundo suelto (Bs)'}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={precioSuelto}
              onChangeText={setPrecioSuelto}
              keyboardType="numeric"
              placeholder={nuevoTipo === 'SOPA' ? '6' : '12'}
            />
          </View>
        </View>
      </View>

      <FlatList
        data={catalogo}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
            onUpdatePrecios={handleUpdatePrecios}
          />
        )}
      />
    </View>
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
    paddingBottom: 28,
  },
});
