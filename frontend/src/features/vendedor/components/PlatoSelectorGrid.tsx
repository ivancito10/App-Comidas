import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModalidadPedido, Plato } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

interface PlatoSelectorGridProps {
  sopas: Plato[];
  segundos: Plato[];
  modalidad?: ModalidadPedido;
  sopaCounts: Record<string, number>;
  segundoCounts: Record<string, number>;
  onIncrementSopa: (plato: Plato) => void;
  onDecrementSopa: (platoId: string) => void;
  onIncrementSegundo: (plato: Plato) => void;
  onDecrementSegundo: (platoId: string) => void;
}

function isOutOfStock(plato: Plato): boolean {
  if (plato.agotado) return true;
  if (
    plato.cantidadDisponible !== null &&
    plato.cantidadDisponible !== undefined &&
    plato.cantidadDisponible <= 0
  ) {
    return true;
  }
  return false;
}

export const PlatoSelectorGrid: React.FC<PlatoSelectorGridProps> = ({
  sopas,
  segundos,
  modalidad = 'MESA',
  sopaCounts,
  segundoCounts,
  onIncrementSopa,
  onDecrementSopa,
  onIncrementSegundo,
  onDecrementSegundo,
}) => {
  const { width } = useWindowDimensions();
  const tabletCardStyle =
    width >= 1200
      ? { minWidth: '23.5%' as const, flexBasis: '23.5%' as const }
      : width >= 768
        ? { minWidth: '31%' as const, flexBasis: '31%' as const }
        : undefined;

  return (
    <View style={styles.container}>
      {/* Sección SOPAS */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>1. Sopas</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{sopas.length} en menú</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {sopas.map((sopa) => {
          const qty = sopaCounts[sopa.id] ?? 0;
          const active = qty > 0;
          const agotado = isOutOfStock(sopa);
          const hasLimit =
            sopa.cantidadDisponible !== null &&
            sopa.cantidadDisponible !== undefined;

          return (
            <TouchableOpacity
              key={sopa.id}
              disabled={agotado}
              style={[
                styles.dishCard,
                tabletCardStyle,
                active && styles.dishCardActive,
                agotado && styles.dishCardDisabled,
              ]}
              onPress={() => onIncrementSopa(sopa)}
              activeOpacity={0.8}
            >
              <View style={styles.dishTopRow}>
                <View
                  style={[
                    styles.dishIconBadge,
                    {
                      backgroundColor: agotado
                        ? COLORS.surfaceMuted
                        : active
                          ? COLORS.primary
                          : COLORS.warningSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name="cafe-outline"
                    size={18}
                    color={
                      agotado
                        ? COLORS.textMuted
                        : active
                          ? '#FFFFFF'
                          : COLORS.warning
                    }
                  />
                </View>

                {agotado ? (
                  <View style={styles.agotadoBadge}>
                    <Text style={styles.agotadoBadgeText}>AGOTADO</Text>
                  </View>
                ) : active ? (
                  <View style={styles.qtyBadge}>
                    <Text style={styles.qtyBadgeText}>{qty}</Text>
                  </View>
                ) : (
                  <Ionicons name="add-circle-outline" size={22} color={COLORS.border} />
                )}
              </View>

              <Text
                style={[
                  styles.dishName,
                  active && styles.dishNameActive,
                  agotado && styles.dishNameDisabled,
                ]}
                numberOfLines={2}
              >
                {sopa.nombre}
              </Text>
              <View style={styles.metaRow}>
                <Text style={styles.dishPrice}>
                  {modalidad === 'FERIA'
                    ? (sopa.precioSueltoFeria ?? sopa.precioSuelto ?? 6)
                    : (sopa.precioSuelto ?? 6)}{' '}
                  Bs
                </Text>
                {hasLimit && !agotado && (
                  <Text style={styles.stockText}>
                    {sopa.cantidadDisponible} disp.
                  </Text>
                )}
              </View>

              {active && !agotado && (
                <View style={styles.inlineStepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => onDecrementSopa(sopa.id)}
                  >
                    <Ionicons name="remove" size={16} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.stepVal}>{qty}</Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, styles.stepBtnPlus]}
                    onPress={() => onIncrementSopa(sopa)}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {sopas.length === 0 && (
          <View style={styles.emptyBox}>
            <Ionicons name="alert-circle-outline" size={18} color={COLORS.danger} />
            <Text style={styles.emptyText}>No hay sopas disponibles ahora</Text>
          </View>
        )}
      </View>

      {/* Sección SEGUNDOS */}
      <View style={[styles.sectionHeader, { marginTop: 8 }]}>
        <Text style={styles.sectionTitle}>2. Segundos</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{segundos.length} en menú</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {segundos.map((seg) => {
          const qty = segundoCounts[seg.id] ?? 0;
          const active = qty > 0;
          const agotado = isOutOfStock(seg);
          const hasLimit =
            seg.cantidadDisponible !== null &&
            seg.cantidadDisponible !== undefined;

          return (
            <TouchableOpacity
              key={seg.id}
              disabled={agotado}
              style={[
                styles.dishCard,
                tabletCardStyle,
                active && styles.dishCardActive,
                agotado && styles.dishCardDisabled,
              ]}
              onPress={() => onIncrementSegundo(seg)}
              activeOpacity={0.8}
            >
              <View style={styles.dishTopRow}>
                <View
                  style={[
                    styles.dishIconBadge,
                    {
                      backgroundColor: agotado
                        ? COLORS.surfaceMuted
                        : active
                          ? COLORS.primary
                          : COLORS.primarySoft,
                    },
                  ]}
                >
                  <Ionicons
                    name="restaurant-outline"
                    size={18}
                    color={
                      agotado
                        ? COLORS.textMuted
                        : active
                          ? '#FFFFFF'
                          : COLORS.primary
                    }
                  />
                </View>

                {agotado ? (
                  <View style={styles.agotadoBadge}>
                    <Text style={styles.agotadoBadgeText}>AGOTADO</Text>
                  </View>
                ) : active ? (
                  <View style={styles.qtyBadge}>
                    <Text style={styles.qtyBadgeText}>{qty}</Text>
                  </View>
                ) : (
                  <Ionicons name="add-circle-outline" size={22} color={COLORS.border} />
                )}
              </View>

              <Text
                style={[
                  styles.dishName,
                  active && styles.dishNameActive,
                  agotado && styles.dishNameDisabled,
                ]}
                numberOfLines={2}
              >
                {seg.nombre}
              </Text>
              <View style={styles.metaRow}>
                <Text style={styles.dishPrice}>
                  {modalidad === 'FERIA'
                    ? `${seg.precioAlmuerzoFeria ?? seg.precioAlmuerzo ?? 15}/${seg.precioSueltoFeria ?? seg.precioSuelto ?? 12}`
                    : `${seg.precioAlmuerzo ?? 15}/${seg.precioSuelto ?? 12}`}{' '}
                  Bs
                </Text>
                {hasLimit && !agotado && (
                  <Text style={styles.stockText}>
                    {seg.cantidadDisponible} disp.
                  </Text>
                )}
              </View>

              {active && !agotado && (
                <View style={styles.inlineStepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => onDecrementSegundo(seg.id)}
                  >
                    <Ionicons name="remove" size={16} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.stepVal}>{qty}</Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, styles.stepBtnPlus]}
                    onPress={() => onIncrementSegundo(seg)}
                  >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {segundos.length === 0 && (
          <View style={styles.emptyBox}>
            <Ionicons name="alert-circle-outline" size={18} color={COLORS.danger} />
            <Text style={styles.emptyText}>No hay segundos disponibles ahora</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  countPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  dishCard: {
    minWidth: '47%',
    flexGrow: 1,
    flexBasis: '47%',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    borderRadius: 18,
    padding: 12,
    gap: 8,
    ...CARD_SHADOW,
  },
  dishCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  dishCardDisabled: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
    opacity: 0.65,
  },
  dishTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dishIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  qtyBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  agotadoBadge: {
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  agotadoBadgeText: {
    color: COLORS.danger,
    fontSize: 10,
    fontWeight: '900',
  },
  dishName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  dishNameActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
  dishNameDisabled: {
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  dishPrice: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.warning,
  },
  inlineStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginTop: 2,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPlus: {
    backgroundColor: COLORS.primary,
  },
  stepVal: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 14,
    flex: 1,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '600',
  },
});
