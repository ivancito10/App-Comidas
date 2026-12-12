import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../theme/theme';
import { MetodoPago } from '../types/pedido.types';
import { OrderBreakdown } from '../utils/pricing';

const QR_YAPE_IMAGE = require('../../assets/qr-yape.png');

interface CobrarModalProps {
  visible: boolean;
  totalCalculado: number;
  breakdown?: Pick<
    OrderBreakdown,
    'almuerzos' | 'sopasSueltas' | 'segundosSueltos' | 'items'
  >;
  title?: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (result: {
    totalFinal: number;
    montoPagado: number | null;
    cambio: number | null;
    metodoPago: MetodoPago;
  }) => void;
}

const QUICK_BILLS = [10, 20, 50, 100, 200];

export const CobrarModal: React.FC<CobrarModalProps> = ({
  visible,
  totalCalculado,
  breakdown,
  title = 'Cobrar Pedido',
  confirmLabel = 'Confirmar Cobro',
  onClose,
  onConfirm,
}) => {
  const [precioFinalInput, setPrecioFinalInput] = useState('');
  const [pagaConInput, setPagaConInput] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('EFECTIVO');

  useEffect(() => {
    if (visible) {
      setPrecioFinalInput(String(totalCalculado));
      setPagaConInput(String(totalCalculado));
      setMetodoPago('EFECTIVO');
    }
  }, [visible, totalCalculado]);

  const totalFinal = Math.max(0, Number(precioFinalInput) || 0);
  const montoPagado =
    pagaConInput.trim() === '' ? null : Math.max(0, Number(pagaConInput) || 0);
  const cambio = montoPagado !== null ? montoPagado - totalFinal : null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <Ionicons name="cash-outline" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>
                Calculado: {totalCalculado} Bs
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {breakdown &&
            (breakdown.almuerzos > 0 ||
              breakdown.sopasSueltas > 0 ||
              breakdown.segundosSueltos > 0) && (
              <View style={styles.breakdownBox}>
                <Text style={styles.breakdownTitle}>Detalle del pedido</Text>

                <View style={styles.breakdownRow}>
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownNum}>{breakdown.almuerzos}</Text>
                    <Text style={styles.breakdownLabel}>Almuerzos</Text>
                  </View>
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownNum}>{breakdown.sopasSueltas}</Text>
                    <Text style={styles.breakdownLabel}>Sopas sueltas</Text>
                  </View>
                  <View style={styles.breakdownItem}>
                    <Text style={styles.breakdownNum}>
                      {breakdown.segundosSueltos}
                    </Text>
                    <Text style={styles.breakdownLabel}>Seg. sueltos</Text>
                  </View>
                </View>

                {breakdown.items && breakdown.items.length > 0 && (
                  <ScrollView
                    style={styles.linesScroll}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                  >
                    {breakdown.items.map((line, idx) => (
                      <View key={`${line.descripcion}-${idx}`} style={styles.lineRow}>
                        <Text style={styles.lineDesc} numberOfLines={2}>
                          {line.cantidad}x {line.descripcion}
                        </Text>
                        <Text style={styles.linePrice}>{line.subtotal} Bs</Text>
                      </View>
                    ))}
                  </ScrollView>
                )}

                <View style={styles.calcTotalRow}>
                  <Text style={styles.calcTotalLabel}>Total calculado</Text>
                  <Text style={styles.calcTotalVal}>{totalCalculado} Bs</Text>
                </View>
              </View>
            )}

          <View style={styles.field}>
            <Text style={styles.label}>
              Precio final a cobrar (Bs) — editable para rebaja
            </Text>
            <TextInput
              style={styles.input}
              value={precioFinalInput}
              onChangeText={setPrecioFinalInput}
              keyboardType="numeric"
              placeholder="0"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Método de pago</Text>
            <View style={styles.methodRow}>
              <TouchableOpacity
                style={[
                  styles.methodBtn,
                  metodoPago === 'EFECTIVO' && styles.methodBtnActive,
                ]}
                onPress={() => setMetodoPago('EFECTIVO')}
              >
                <Ionicons
                  name="cash-outline"
                  size={16}
                  color={metodoPago === 'EFECTIVO' ? '#FFFFFF' : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.methodText,
                    metodoPago === 'EFECTIVO' && styles.methodTextActive,
                  ]}
                >
                  Efectivo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.methodBtn,
                  metodoPago === 'QR' && styles.methodBtnQrActive,
                ]}
                onPress={() => setMetodoPago('QR')}
              >
                <Ionicons
                  name="qr-code-outline"
                  size={16}
                  color={metodoPago === 'QR' ? '#FFFFFF' : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.methodText,
                    metodoPago === 'QR' && styles.methodTextActive,
                  ]}
                >
                  QR
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {metodoPago === 'EFECTIVO' ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Con cuánto paga (Bs)</Text>
                <View style={styles.billsRow}>
                  <TouchableOpacity
                    style={styles.billChip}
                    onPress={() => setPagaConInput(String(totalFinal))}
                  >
                    <Text style={styles.billChipText}>Exacto</Text>
                  </TouchableOpacity>
                  {QUICK_BILLS.map((bill) => (
                    <TouchableOpacity
                      key={bill}
                      style={styles.billChip}
                      onPress={() => setPagaConInput(String(bill))}
                    >
                      <Text style={styles.billChipText}>{bill} Bs</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  value={pagaConInput}
                  onChangeText={setPagaConInput}
                  keyboardType="numeric"
                  placeholder="Monto recibido"
                />
              </View>

              {cambio !== null && (
                <View
                  style={[
                    styles.cambioBox,
                    {
                      backgroundColor:
                        cambio >= 0 ? COLORS.successSoft : COLORS.dangerSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cambioLabel,
                      { color: cambio >= 0 ? COLORS.success : COLORS.danger },
                    ]}
                  >
                    {cambio >= 0 ? 'Cambio a devolver:' : 'Falta por pagar:'}
                  </Text>
                  <Text
                    style={[
                      styles.cambioValue,
                      { color: cambio >= 0 ? COLORS.success : COLORS.danger },
                    ]}
                  >
                    {Math.abs(cambio)} Bs
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.qrSection}>
              <View style={[styles.cambioBox, { backgroundColor: '#EEF2FF', width: '100%' }]}>
                <Text style={[styles.cambioLabel, { color: '#4338CA' }]}>
                  Pago exacto por QR:
                </Text>
                <Text style={[styles.cambioValue, { color: '#4338CA' }]}>
                  {totalFinal} Bs
                </Text>
              </View>
              <View style={styles.qrImageCard}>
                <Image
                  source={QR_YAPE_IMAGE}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
                <Text style={styles.qrHint}>
                  Escanea este QR de Yape para pagar {totalFinal} Bs
                </Text>
              </View>
            </View>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() =>
                onConfirm({
                  totalFinal,
                  montoPagado: metodoPago === 'QR' ? totalFinal : montoPagado,
                  cambio:
                    metodoPago === 'QR'
                      ? 0
                      : cambio !== null && cambio >= 0
                        ? cambio
                        : 0,
                  metodoPago,
                })
              }
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    ...CARD_SHADOW,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  breakdownBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  breakdownTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  breakdownItem: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  breakdownNum: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
  },
  breakdownLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  linesScroll: {
    maxHeight: 120,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  lineDesc: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  linePrice: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  calcTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  calcTotalLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  calcTotalVal: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  billsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  billChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  billChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  cambioBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
  },
  cambioLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  cambioValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    ...SOFT_SHADOW,
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  methodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  methodBtnActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  methodBtnQrActive: {
    backgroundColor: '#4338CA',
    borderColor: '#4338CA',
  },
  methodText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  methodTextActive: {
    color: '#FFFFFF',
  },
  qrSection: {
    alignItems: 'center',
    gap: 10,
  },
  qrImageCard: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 10,
    gap: 6,
  },
  qrImage: {
    width: 260,
    height: 260,
    borderRadius: 12,
  },
  qrHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
    textAlign: 'center',
  },
});
