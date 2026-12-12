import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Plato } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

interface PlatoSwitchItemProps {
  plato: Plato;
  onToggleActivo: (id: string, activoHoy: boolean) => void;
  onToggleAgotado: (id: string, agotado: boolean) => void;
  onEdit: (plato: Plato) => void;
}

export const PlatoSwitchItem: React.FC<PlatoSwitchItemProps> = ({
  plato,
  onToggleActivo,
  onToggleAgotado,
  onEdit,
}) => {
  const isSopa = plato.tipo === 'SOPA';
  const presas = plato.presas ?? [];

  return (
    <View style={[styles.card, plato.agotado && styles.cardAgotado]}>
      <View style={styles.row}>
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: plato.agotado
                ? COLORS.dangerSoft
                : isSopa
                  ? COLORS.warningSoft
                  : COLORS.primarySoft,
            },
          ]}
        >
          <Ionicons
            name={isSopa ? 'cafe-outline' : 'restaurant-outline'}
            size={20}
            color={
              plato.agotado
                ? COLORS.danger
                : isSopa
                  ? COLORS.warning
                  : COLORS.primary
            }
          />
        </View>

        <View style={styles.info}>
          <Text style={styles.tipoTag}>{plato.tipo}</Text>
          <Text style={[styles.nombre, plato.agotado && styles.nombreAgotado]}>
            {plato.nombre}
          </Text>
          <View style={styles.badgesRow}>
            <View style={styles.priceBadge}>
              <Text style={styles.priceText}>
                {isSopa
                  ? `Mesa/Llevar: ${plato.precioSuelto ?? 6} Bs`
                  : `Mesa/Llevar: ${plato.precioAlmuerzo ?? 15}/${plato.precioSuelto ?? 12} Bs`}
              </Text>
            </View>
            {(plato.precioAlmuerzoFeria !== null && plato.precioAlmuerzoFeria !== undefined) ||
            (plato.precioSueltoFeria !== null && plato.precioSueltoFeria !== undefined) ? (
              <View style={[styles.priceBadge, { backgroundColor: '#ECFDF5' }]}>
                <Text style={[styles.priceText, { color: '#047857' }]}>
                  {isSopa
                    ? `Feria: ${plato.precioSueltoFeria ?? plato.precioSuelto ?? 6} Bs`
                    : `Feria: ${plato.precioAlmuerzoFeria ?? plato.precioAlmuerzo ?? 15}/${plato.precioSueltoFeria ?? plato.precioSuelto ?? 12} Bs`}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity
              style={styles.editPill}
              onPress={() => onEdit(plato)}
              activeOpacity={0.75}
            >
              <Ionicons name="create-outline" size={12} color={COLORS.info} />
              <Text style={styles.editPillText}>Editar</Text>
            </TouchableOpacity>
            {plato.cantidadDisponible !== null &&
              plato.cantidadDisponible !== undefined && (
                <TouchableOpacity
                  style={[
                    styles.stockBadge,
                    {
                      backgroundColor:
                        plato.cantidadDisponible <= 0
                          ? COLORS.dangerSoft
                          : COLORS.warningSoft,
                    },
                  ]}
                  onPress={() => onEdit(plato)}
                >
                  <Text
                    style={[
                      styles.stockBadgeText,
                      {
                        color:
                          plato.cantidadDisponible <= 0
                            ? COLORS.danger
                            : COLORS.warning,
                      },
                    ]}
                  >
                    Quedan: {plato.cantidadDisponible}
                  </Text>
                </TouchableOpacity>
              )}
          </View>
          {presas.length > 0 && (
            <Text style={styles.presasText} numberOfLines={2}>
              Presas: {presas.map((p) => `${p.nombre} (${p.cantidad})`).join(' • ')}
            </Text>
          )}
        </View>

        <View style={styles.controls}>
          <View style={styles.switchBlock}>
            <Text style={styles.switchLabel}>Hoy</Text>
            <Switch
              value={plato.activoHoy}
              onValueChange={(val) => onToggleActivo(plato.id, val)}
              trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
              thumbColor={plato.activoHoy ? COLORS.primary : '#F4F4F5'}
            />
          </View>

          {plato.activoHoy && (
            <TouchableOpacity
              style={[
                styles.agotadoBtn,
                plato.agotado ? styles.agotadoBtnOn : styles.agotadoBtnOff,
              ]}
              onPress={() => onToggleAgotado(plato.id, !plato.agotado)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.agotadoBtnText,
                  { color: plato.agotado ? COLORS.danger : COLORS.success },
                ]}
              >
                {plato.agotado ? 'Agotado' : 'Disponible'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 10,
    ...CARD_SHADOW,
  },
  cardAgotado: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  tipoTag: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  nombre: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  nombreAgotado: {
    textDecorationLine: 'line-through',
    color: COLORS.danger,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  priceBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  priceText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.infoSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  editPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.info,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stockBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  presasText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchBlock: {
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  agotadoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
  },
  agotadoBtnOff: {
    backgroundColor: COLORS.successSoft,
  },
  agotadoBtnOn: {
    backgroundColor: '#FEE2E2',
  },
  agotadoBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
