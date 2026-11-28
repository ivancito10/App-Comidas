import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../theme/theme';

const NOTAS_STORAGE_KEY = '@app_comida_preset_notas';
const DEFAULT_NOTAS = [
  'Normal',
  'Arroz en vez de mote',
  'Sin llajwa',
  'En tupper propio',
  'Poco arroz',
];

interface NotasChipsProps {
  selectedNotas: string[];
  onToggleNota: (nota: string) => void;
  customNote?: string;
  onChangeCustomNote?: (text: string) => void;
  onAddCustomNote?: () => void;
}

export const NotasChips: React.FC<NotasChipsProps> = ({
  selectedNotas,
  onToggleNota,
  customNote = '',
  onChangeCustomNote,
  onAddCustomNote,
}) => {
  const [presetNotas, setPresetNotas] = useState<string[]>(DEFAULT_NOTAS);
  const [editing, setEditing] = useState(false);
  const [newNota, setNewNota] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(NOTAS_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPresetNotas(parsed);
          }
        }
      })
      .catch(() => {});
  }, []);

  const persistNotas = (next: string[]) => {
    setPresetNotas(next);
    AsyncStorage.setItem(NOTAS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const handleAddNota = () => {
    const clean = newNota.trim();
    if (!clean) return;
    if (!presetNotas.includes(clean)) {
      persistNotas([...presetNotas, clean]);
    }
    setNewNota('');
  };

  const handleRemovePreset = (nota: string) => {
    const next = presetNotas.filter((n) => n !== nota);
    persistNotas(next);
    if (selectedNotas.includes(nota)) {
      onToggleNota(nota);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="options-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.title}>Detalles rápidos</Text>
        </View>

        <TouchableOpacity
          style={[styles.editBtn, editing && styles.editBtnActive]}
          onPress={() => setEditing((v) => !v)}
          activeOpacity={0.75}
        >
          <Ionicons
            name={editing ? 'checkmark' : 'create-outline'}
            size={14}
            color={editing ? '#FFFFFF' : COLORS.primary}
          />
          <Text style={[styles.editBtnText, editing && styles.editBtnTextActive]}>
            {editing ? 'Listo' : 'Editar'}
          </Text>
        </TouchableOpacity>
      </View>

      {editing && (
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            value={newNota}
            onChangeText={setNewNota}
            placeholder="Nuevo detalle (ej. Sin ensalada)"
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAddNota}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.row}>
        {presetNotas.map((nota) => {
          const active = selectedNotas.includes(nota);
          return (
            <View
              key={nota}
              style={[styles.chip, active && !editing && styles.chipActive]}
            >
              <TouchableOpacity
                style={styles.chipMain}
                onPress={() => (editing ? undefined : onToggleNota(nota))}
                activeOpacity={editing ? 1 : 0.78}
              >
                {!editing && (
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'add-circle-outline'}
                    size={16}
                    color={active ? '#FFFFFF' : COLORS.primary}
                  />
                )}
                <Text
                  style={[
                    styles.chipText,
                    active && !editing && styles.chipTextActive,
                  ]}
                >
                  {nota}
                </Text>
              </TouchableOpacity>

              {editing && (
                <TouchableOpacity
                  style={styles.removeChipBtn}
                  onPress={() => handleRemovePreset(nota)}
                >
                  <Ionicons name="close" size={14} color={COLORS.danger} />
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      {onChangeCustomNote && (
        <View style={styles.customRow}>
          <TextInput
            style={styles.customInput}
            value={customNote}
            onChangeText={onChangeCustomNote}
            onSubmitEditing={onAddCustomNote}
            returnKeyType="done"
            placeholder="Detalle libre (ej. Poco fideo, Sopa tibia, Sin cebolla)..."
            placeholderTextColor={COLORS.textMuted}
          />
          {customNote.trim().length > 0 && onAddCustomNote && (
            <TouchableOpacity style={styles.customAddBtn} onPress={onAddCustomNote}>
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  editBtnActive: {
    backgroundColor: COLORS.primary,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  editBtnTextActive: {
    color: '#FFFFFF',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.text,
  },
  addBtn: {
    width: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  removeChipBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginTop: 2,
  },
  customInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.text,
  },
  customAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
