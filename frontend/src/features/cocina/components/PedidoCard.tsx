import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ModalidadPedido, Pedido } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

export type DishFilter = 'TODOS' | 'SOPAS' | 'SEGUNDOS';

interface PedidoCardProps {
  pedido: Pedido;
  onDespachar: (id: string) => void;
  onDeshacerDespacho?: (pedido: Pedido) => void;
  onDespacharParcial?: (id: string, tipo: 'SOPA' | 'SEGUNDO') => void;
  onServirItem?: (pedidoId: string, itemId: string, servido: boolean) => void;
  onEdit?: (pedido: Pedido) => void;
  onCancel?: (pedido: Pedido) => void;
  onReactivar?: (pedido: Pedido) => void;
  dispatching?: boolean;
  dishFilter?: DishFilter;
  canDispatch?: boolean;
  onlyParaLlevar?: boolean;
  onlyEnMesa?: boolean;
}

const MODALIDAD_STYLES: Record<
  ModalidadPedido,
  {
    accent: string;
    softBg: string;
    badgeText: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  MESA: {
    accent: COLORS.info,
    softBg: COLORS.infoSoft,
    badgeText: '#1E40AF',
    label: 'MESA • Plato',
    icon: 'restaurant-outline',
  },
  LLEVAR: {
    accent: COLORS.primary,
    softBg: COLORS.primarySoft,
    badgeText: COLORS.primaryDark,
    label: 'PARA LLEVAR • Envase',
    icon: 'bag-handle-outline',
  },
  FERIA: {
    accent: COLORS.success,
    softBg: COLORS.successSoft,
    badgeText: '#166534',
    label: 'FERIA • Envase',
    icon: 'storefront-outline',
  },
};

function getResumenPedido(pedido: Pedido): string {
  let sopas = 0;
  let segundos = 0;
  for (const it of pedido.items) {
    if (it.sopaNombre) sopas += it.cantidad;
    if (it.segundoNombre) segundos += it.cantidad;
  }
  const almuerzos = Math.min(sopas, segundos);
  const sopasSueltas = Math.max(0, sopas - segundos);
  const segundosSueltos = Math.max(0, segundos - sopas);
  const parts: string[] = [];
  if (almuerzos > 0) parts.push(`${almuerzos} ${almuerzos === 1 ? 'Almuerzo' : 'Almuerzos'}`);
  if (sopasSueltas > 0) parts.push(`${sopasSueltas} ${sopasSueltas === 1 ? 'Sopa suelta' : 'Sopas sueltas'}`);
  if (segundosSueltos > 0) parts.push(`${segundosSueltos} ${segundosSueltos === 1 ? 'Segundo suelto' : 'Segundos sueltos'}`);
  return parts.join(' • ');
}

export const PedidoCard: React.FC<PedidoCardProps> = ({
  pedido,
  onDespachar,
  onDeshacerDespacho,
  onDespacharParcial,
  onServirItem,
  onEdit,
  onCancel,
  onReactivar,
  dispatching = false,
  dishFilter = 'TODOS',
  canDispatch = true,
  onlyParaLlevar = false,
  onlyEnMesa = false,
}) => {
  const theme = MODALIDAD_STYLES[pedido.modalidad];
  const hora = new Date(pedido.creadoEn).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const resumen = getResumenPedido(pedido);

  const visibleItems = pedido.items.filter((item) => {
    if (onlyParaLlevar && pedido.modalidad !== 'LLEVAR' && !item.paraLlevar) {
      return false;
    }
    if (onlyEnMesa && item.paraLlevar) {
      return false;
    }
    if (dishFilter === 'SOPAS') return Boolean(item.sopaNombre);
    if (dishFilter === 'SEGUNDOS') return Boolean(item.segundoNombre);
    return true;
  });

  if (visibleItems.length === 0) return null;

  const hasSopas = pedido.items.some((i) => Boolean(i.sopaNombre));
  const hasSegundos = pedido.items.some((i) => Boolean(i.segundoNombre));
  const sopasListas = Boolean(pedido.sopasServidas);
  const segundosListos = Boolean(pedido.segundosServidos);
  const isItemServed = (it: Pedido['items'][number]) => {
    if (pedido.estado === 'DESPACHADO') return true;
    if (it.servido !== undefined) return Boolean(it.servido);
    return (
      (!it.sopaNombre || sopasListas) &&
      (!it.segundoNombre || segundosListos) &&
      Boolean(it.sopaNombre || it.segundoNombre)
    );
  };
  const filteredSectionServed =
    visibleItems.every(isItemServed) || pedido.estado === 'DESPACHADO';

  return (
    <View style={[styles.card, filteredSectionServed && styles.cardServed]}>
      <View style={[styles.accentStrip, { backgroundColor: theme.accent }]} />

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={[styles.badgePill, { backgroundColor: theme.softBg }]}>
            <Ionicons name={theme.icon} size={14} color={theme.accent} />
            <Text style={[styles.modalidadLabel, { color: theme.badgeText }]}>
              {theme.label}
            </Text>
          </View>

          <View style={styles.timePill}>
            {onEdit && pedido.estado === 'PENDIENTE' && (
              <TouchableOpacity
                style={styles.editIconBtn}
                onPress={() => onEdit(pedido)}
              >
                <Ionicons name="create-outline" size={14} color={COLORS.info} />
              </TouchableOpacity>
            )}
            <Ionicons name="time-outline" size={13} color={COLORS.textSecondary} />
            <Text style={styles.hora}>{hora}</Text>
          </View>
        </View>

        {pedido.ticketNumero || pedido.referencia || pedido.vendedorNombre ? (
          <View style={styles.refRow}>
            <View style={styles.refLeft}>
              {pedido.ticketNumero ? (
                <View style={styles.ticketPill}>
                  <Ionicons name="ticket-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.ticketText}>
                    Ticket {pedido.ticketNumero}
                  </Text>
                </View>
              ) : null}
              {pedido.referencia ? (
                <Text style={styles.referencia}>{pedido.referencia}</Text>
              ) : null}
            </View>
            {pedido.vendedorNombre ? (
              <View style={styles.vendedorPill}>
                <Ionicons name="person" size={12} color={COLORS.primaryDark} />
                <Text style={styles.vendedorText}>{pedido.vendedorNombre}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {resumen ? (
          <View style={styles.resumenPill}>
            <Text style={styles.resumenText}>{resumen}</Text>
          </View>
        ) : null}

        <View style={styles.body}>
          {visibleItems.map((item, idx) => {
            const itemServed = isItemServed(item);
            return (
              <View
                key={item.id ?? idx}
                style={[
                  styles.itemBlock,
                  idx > 0 && styles.itemBlockBorder,
                  item.paraLlevar && styles.itemBlockParaLlevar,
                  itemServed && !filteredSectionServed && styles.itemBlockServed,
                ]}
              >
              <View
                style={[
                  styles.qtyBadge,
                  {
                    backgroundColor: item.paraLlevar ? '#E0E7FF' : theme.softBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.qtyText,
                    { color: item.paraLlevar ? '#4338CA' : theme.accent },
                  ]}
                >
                  x{item.cantidad}
                </Text>
              </View>

              <View style={styles.itemDetails}>
                {item.paraLlevar && (
                  <View style={styles.paraLlevarBadge}>
                    <Ionicons name="bag-handle-outline" size={11} color="#FFFFFF" />
                    <Text style={styles.paraLlevarBadgeText}>PARA LLEVAR</Text>
                  </View>
                )}
                {dishFilter !== 'SEGUNDOS' && item.sopaNombre ? (
                  <View style={styles.dishStatusRow}>
                    <Text
                      style={[
                        styles.dishLine,
                        itemServed && styles.dishLineServed,
                      ]}
                    >
                      Sopa: {item.sopaNombre}
                    </Text>
                    {canDispatch && pedido.estado === 'PENDIENTE' && onServirItem && item.id ? (
                      <TouchableOpacity
                        style={itemServed ? styles.servedBadge : styles.servirItemBtn}
                        onPress={() => onServirItem(pedido.id, item.id!, !itemServed)}
                      >
                        <Text
                          style={
                            itemServed ? styles.servedBadgeText : styles.servirItemBtnText
                          }
                        >
                          {itemServed ? '✓ Servida' : 'Servir'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      itemServed && (
                        <View style={styles.servedBadge}>
                          <Text style={styles.servedBadgeText}>✓ Servida</Text>
                        </View>
                      )
                    )}
                  </View>
                ) : null}

                {dishFilter !== 'SOPAS' && item.segundoNombre ? (
                  <View style={styles.dishStatusRow}>
                    <Text
                      style={[
                        styles.dishLine,
                        itemServed && styles.dishLineServed,
                      ]}
                    >
                      Segundo: {item.segundoNombre}
                      {item.presa ? ` • ${item.presa}` : ''}
                      {item.guarnicion ? ` (${item.guarnicion.toLowerCase()})` : ' (normal)'}
                    </Text>
                    {canDispatch && pedido.estado === 'PENDIENTE' && onServirItem && item.id ? (
                      <TouchableOpacity
                        style={itemServed ? styles.servedBadge : styles.servirItemBtn}
                        onPress={() => onServirItem(pedido.id, item.id!, !itemServed)}
                      >
                        <Text
                          style={
                            itemServed ? styles.servedBadgeText : styles.servirItemBtnText
                          }
                        >
                          {itemServed ? '✓ Servido' : 'Servir'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      itemServed && (
                        <View style={styles.servedBadge}>
                          <Text style={styles.servedBadgeText}>✓ Servido</Text>
                        </View>
                      )
                    )}
                  </View>
                ) : null}

                {item.notas && item.notas.length > 0 ? (
                  <View style={styles.notasRow}>
                    {item.notas.map((n) => (
                      <View key={n} style={styles.notaTag}>
                        <Text style={styles.notaTagText}>{n}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
            );
          })}
        </View>

        {pedido.estado === 'PENDIENTE' && (onEdit || onCancel) && (
          <View style={styles.manageRow}>
            {onEdit && (
              <TouchableOpacity
                style={styles.manageEditBtn}
                onPress={() => onEdit(pedido)}
                disabled={dispatching}
                activeOpacity={0.8}
              >
                <Ionicons name="create-outline" size={15} color={COLORS.info} />
                <Text style={styles.manageEditText}>Editar</Text>
              </TouchableOpacity>
            )}
            {onCancel && (
              <TouchableOpacity
                style={styles.manageCancelBtn}
                onPress={() => onCancel(pedido)}
                disabled={dispatching}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
                <Text style={styles.manageCancelText}>Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {pedido.estado === 'CANCELADO' ? (
          onReactivar ? (
            <TouchableOpacity
              style={[styles.despacharBtn, { backgroundColor: COLORS.success }]}
              onPress={() => onReactivar(pedido)}
              disabled={dispatching}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.despacharText}>
                {dispatching ? 'Activando...' : 'Activar pedido'}
              </Text>
            </TouchableOpacity>
          ) : null
        ) : pedido.estado === 'DESPACHADO' ? (
          canDispatch && onDeshacerDespacho ? (
            <TouchableOpacity
              style={[styles.despacharBtn, { backgroundColor: COLORS.warning }]}
              onPress={() => onDeshacerDespacho(pedido)}
              disabled={dispatching}
              activeOpacity={0.85}
            >
              <Ionicons name="arrow-undo-outline" size={19} color="#FFFFFF" />
              <Text style={styles.despacharText}>
                {dispatching ? 'Retrocediendo...' : 'Retroceder a pendiente'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.alreadyServed}>
              <Text style={styles.alreadyServedText}>✓ Despachado</Text>
            </View>
          )
        ) : !canDispatch ? (
          <View style={styles.alreadyServed}>
            <Text style={styles.alreadyServedText}>
              {filteredSectionServed ? '✓ Servido' : 'En preparación'}
            </Text>
          </View>
        ) : dishFilter === 'SOPAS' && onDespacharParcial ? (
          sopasListas ? <View style={styles.alreadyServed}><Text style={styles.alreadyServedText}>✓ Sopas servidas</Text></View> :
          <TouchableOpacity
            style={[styles.despacharBtn, { backgroundColor: COLORS.warning }]}
            onPress={() => onDespacharParcial(pedido.id, 'SOPA')}
            disabled={dispatching}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.despacharText}>
              {dispatching ? 'Marcando...' : 'Sopa servida'}
            </Text>
          </TouchableOpacity>
        ) : dishFilter === 'SEGUNDOS' && onDespacharParcial ? (
          segundosListos ? <View style={styles.alreadyServed}><Text style={styles.alreadyServedText}>✓ Segundos servidos</Text></View> :
          <TouchableOpacity
            style={[styles.despacharBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => onDespacharParcial(pedido.id, 'SEGUNDO')}
            disabled={dispatching}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.despacharText}>
              {dispatching ? 'Marcando...' : 'Segundo servido'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.actionsCol}>
            {onDespacharParcial && hasSopas && hasSegundos && (!sopasListas || !segundosListos) && (
              <View style={styles.partialRow}>
                {!sopasListas && (
                  <TouchableOpacity
                    style={[styles.partialBtn, { backgroundColor: COLORS.warningSoft }]}
                    onPress={() => onDespacharParcial(pedido.id, 'SOPA')}
                    disabled={dispatching}
                  >
                    <Text style={[styles.partialBtnText, { color: COLORS.warning }]}>
                      ✓ Sopa servida
                    </Text>
                  </TouchableOpacity>
                )}
                {!segundosListos && (
                  <TouchableOpacity
                    style={[styles.partialBtn, { backgroundColor: COLORS.primarySoft }]}
                    onPress={() => onDespacharParcial(pedido.id, 'SEGUNDO')}
                    disabled={dispatching}
                  >
                    <Text style={[styles.partialBtnText, { color: COLORS.primaryDark }]}>
                      ✓ Segundo servido
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {canDispatch && <TouchableOpacity
              style={[styles.despacharBtn, { backgroundColor: theme.accent }]}
              onPress={() => onDespachar(pedido.id)}
              disabled={dispatching}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.despacharText}>
                {dispatching ? 'Despachando...' : 'Despachado'}
              </Text>
            </TouchableOpacity>}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  cardServed: {
    backgroundColor: '#E4E4E7',
    opacity: 0.72,
  },
  editIconBtn: {
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  readonlyPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  readonlyText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  accentStrip: {
    width: 6,
  },
  content: {
    flex: 1,
    padding: 14,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modalidadLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  refLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    flex: 1,
  },
  ticketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.text,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ticketText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  referencia: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  vendedorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  vendedorText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  resumenPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  resumenText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  hora: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  body: {
    gap: 10,
    paddingVertical: 2,
  },
  itemBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemBlockBorder: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  qtyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  qtyText: {
    fontSize: 15,
    fontWeight: '900',
  },
  itemDetails: {
    flex: 1,
    gap: 3,
  },
  dishStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  dishLine: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  dishLineServed: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  servedBadge: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  servedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  alreadyServed: {
    alignItems: 'center',
    backgroundColor: '#D4D4D8',
    borderRadius: 999,
    paddingVertical: 10,
  },
  alreadyServedText: { color: '#52525B', fontWeight: '800' },
  actionsCol: {
    gap: 8,
    marginTop: 2,
  },
  partialRow: {
    flexDirection: 'row',
    gap: 8,
  },
  partialBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partialBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  notasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  notaTag: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  notaTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  despacharBtn: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  despacharText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  manageRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  manageEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  manageEditText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.info,
  },
  manageCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  manageCancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.danger,
  },
  itemBlockParaLlevar: {
    backgroundColor: '#EEF2FF',
    borderLeftWidth: 4,
    borderLeftColor: '#4338CA',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginVertical: 2,
  },
  itemBlockServed: {
    backgroundColor: '#E4E4E7',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
    opacity: 0.78,
  },
  servirItemBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  servirItemBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  paraLlevarBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#4338CA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  paraLlevarBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
