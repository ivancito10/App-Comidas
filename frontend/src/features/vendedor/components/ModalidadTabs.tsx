import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModalidadPedido, Referencia, UsuarioRol } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

interface ModalidadTabsProps {
  modalidad: ModalidadPedido;
  usuarioRol?: UsuarioRol;
  ticketNumero: string;
  referencia: string;
  mesas: Referencia[];
  caseras: Referencia[];
  onSelectModalidad: (m: ModalidadPedido) => void;
  onChangeTicketNumero: (t: string) => void;
  onChangeReferencia: (ref: string) => void;
}

const MODALIDADES: Array<{
  key: ModalidadPedido;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  { key: 'MESA', label: 'Mesa', icon: 'restaurant-outline', color: COLORS.info },
  { key: 'LLEVAR', label: 'Llevar', icon: 'bag-handle-outline', color: COLORS.primary },
  { key: 'FERIA', label: 'Feria', icon: 'storefront-outline', color: COLORS.success },
];

const FAMILIA_TAGS = ['Fam 1', 'Fam 2', 'Fam 3', 'Izq', 'Centro', 'Der'];

export const ModalidadTabs: React.FC<ModalidadTabsProps> = ({
  modalidad,
  usuarioRol,
  ticketNumero,
  referencia,
  mesas,
  caseras,
  onSelectModalidad,
  onChangeTicketNumero,
  onChangeReferencia,
}) => {
  const quickOptions =
    modalidad === 'MESA'
      ? mesas.map((m) => m.nombre)
      : caseras.map((c) => c.nombre);

  const handleToggleFamilia = (tag: string) => {
    const base = referencia.split('(')[0].trim();
    if (!base) {
      onChangeReferencia(tag);
      return;
    }
    const currentHasTag = referencia.includes(`(${tag})`);
    onChangeReferencia(currentHasTag ? base : `${base} (${tag})`);
  };

  return (
    <View style={styles.card}>
      <View style={styles.tabsRow}>
        {MODALIDADES.filter((m) => usuarioRol === 'FERIA' ? m.key === 'FERIA' : usuarioRol === 'MESERO' ? m.key !== 'FERIA' : true).map((m) => {
          const active = modalidad === m.key;
          return (
            <TouchableOpacity
              key={m.key}
              style={[styles.tab, active && { backgroundColor: m.color }]}
              onPress={() => onSelectModalidad(m.key)}
              activeOpacity={0.82}
            >
              <Ionicons
                name={m.icon}
                size={16}
                color={active ? '#FFFFFF' : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: active ? '#FFFFFF' : COLORS.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.refContainer}>
        <View style={styles.quickRow}>
          {quickOptions.map((opt) => {
            const selected =
              referencia === opt || referencia.startsWith(`${opt} (`);
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.quickChip, selected && styles.quickChipSelected]}
                onPress={() => onChangeReferencia(selected ? '' : opt)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    selected && styles.quickChipTextSelected,
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {modalidad === 'MESA' && (
          <View style={styles.familiaRow}>
            <Text style={styles.familiaLabel}>Grupo en mesa:</Text>
            {FAMILIA_TAGS.map((tag) => {
              const active = referencia.includes(`(${tag})`) || referencia === tag;
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.famChip, active && styles.famChipActive]}
                  onPress={() => handleToggleFamilia(tag)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.famChipText,
                      active && styles.famChipTextActive,
                    ]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.dualInputsRow}>
          <View style={[styles.inputWrap, styles.ticketInputWrap]}>
            <Ionicons name="ticket-outline" size={16} color={COLORS.primary} />
            <TextInput
              style={styles.input}
              value={ticketNumero}
              onChangeText={onChangeTicketNumero}
              placeholder="Ticket # (auto)"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={[styles.inputWrap, { flex: 1 }]}>
            <Ionicons name="person-outline" size={16} color={COLORS.textMuted} />
            <TextInput
              style={styles.input}
              value={referencia}
              onChangeText={onChangeReferencia}
              placeholder={
                modalidad === 'MESA'
                  ? 'Mesa / Familia'
                  : 'Referencia / Persona'
              }
              placeholderTextColor={COLORS.textMuted}
            />
            {referencia.length > 0 && (
              <TouchableOpacity onPress={() => onChangeReferencia('')}>
                <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 12,
    ...CARD_SHADOW,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 999,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '800',
  },
  refContainer: {
    gap: 8,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickChipSelected: {
    backgroundColor: COLORS.primary,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  quickChipTextSelected: {
    color: '#FFFFFF',
  },
  familiaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  familiaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  famChip: {
    backgroundColor: COLORS.infoSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  famChipActive: {
    backgroundColor: COLORS.info,
  },
  famChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E40AF',
  },
  famChipTextActive: {
    color: '#FFFFFF',
  },
  dualInputsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ticketInputWrap: {
    width: 126,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    padding: 0,
  },
});
