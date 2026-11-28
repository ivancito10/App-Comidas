import React, { useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Plato } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

interface PlatoSwitchItemProps {
  plato: Plato;
  onToggleActivo: (id: string, activoHoy: boolean) => void;
  onToggleAgotado: (id: string, agotado: boolean) => void;
  onUpdatePrecios: (
    id: string,
    precioAlmuerzo: number,
    precioSuelto: number,
  ) => void;
}

export const PlatoSwitchItem: React.FC<PlatoSwitchItemProps> = ({
  plato,
  onToggleActivo,
  onToggleAgotado,
  onUpdatePrecios,
}) => {
  const isSopa = plato.tipo === 'SOPA';
  const [editingPrice, setEditingPrice] = useState(false);
  const [pAlmuerzo, setPAlmuerzo] = useState(String(plato.precioAlmuerzo ?? 15));
  const [pSuelto, setPSuelto] = useState(
    String(plato.precioSuelto ?? (isSopa ? 6 : 12)),
  );

  const handleSavePrices = () => {
    const a = Number(pAlmuerzo) || 0;
    const s = Number(pSuelto) || 0;
    onUpdatePrecios(plato.id, a, s);
    setEditingPrice(false);
  };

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
          <TouchableOpacity
            style={styles.priceBadge}
            onPress={() => setEditingPrice((v) => !v)}
          >
            <Text style={styles.priceText}>
              {isSopa
                ? `Suelta: ${plato.precioSuelto ?? 6} Bs`
                : `C/sopa: ${plato.precioAlmuerzo ?? 15} Bs • Suelto: ${plato.precioSuelto ?? 12} Bs`}
            </Text>
            <Ionicons name="pencil" size={11} color={COLORS.primary} />
          </TouchableOpacity>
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

      {editingPrice && (
        <View style={styles.priceEditRow}>
          {!isSopa && (
            <View style={styles.priceInputBox}>
              <Text style={styles.priceInputLabel}>Con sopa (Bs)</Text>
              <TextInput
                style={styles.priceInput}
                value={pAlmuerzo}
                onChangeText={setPAlmuerzo}
                keyboardType="numeric"
              />
            </View>
          )}
          <View style={styles.priceInputBox}>
            <Text style={styles.priceInputLabel}>
              {isSopa ? 'Sopa suelta (Bs)' : 'Suelto (Bs)'}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={pSuelto}
              onChangeText={setPSuelto}
              keyboardType="numeric"
            />
          </View>
          <TouchableOpacity style={styles.savePriceBtn} onPress={handleSavePrices}>
            <Text style={styles.savePriceText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      )}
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
    gap: 10,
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
    gap: 2,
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
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 2,
  },
  priceText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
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
  priceEditRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  priceInputBox: {
    flex: 1,
    gap: 3,
  },
  priceInputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  priceInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  savePriceBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  savePriceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
