import React, { useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DishFilter, PedidoCard } from '../components/PedidoCard';
import { useColaCocina } from '../hooks/useColaCocina';
import { CARD_SHADOW, COLORS } from '../../../theme/theme';

type SourceFilter =
  | { kind: 'TODOS' }
  | { kind: 'MESA' }
  | { kind: 'LLEVAR' }
  | { kind: 'VENDEDOR'; nombre: string };

const DISH_TABS: Array<{
  key: DishFilter;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'TODOS', label: 'Todos los platos', icon: 'layers-outline' },
  { key: 'SOPAS', label: 'Solo Sopas', icon: 'cafe-outline' },
  { key: 'SEGUNDOS', label: 'Solo Segundos', icon: 'restaurant-outline' },
];

export const DespachoScreen: React.FC = () => {
  const {
    pedidos,
    loading,
    voiceEnabled,
    setVoiceEnabled,
    dispatchingId,
    despacharPedido,
    despacharParcial,
    refreshCola,
  } = useColaCocina();

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>({ kind: 'TODOS' });
  const [dishFilter, setDishFilter] = useState<DishFilter>('TODOS');
  const { width } = useWindowDimensions();
  const numColumns = width >= 1200 ? 3 : width >= 768 ? 2 : 1;

  const vendedoresFeria = useMemo(() => {
    const names = new Set<string>();
    for (const p of pedidos) {
      if (p.vendedorNombre) names.add(p.vendedorNombre);
    }
    return Array.from(names);
  }, [pedidos]);

  const filteredPedidos = useMemo(() => {
    return pedidos.filter((p) => {
      if (sourceFilter.kind === 'MESA' && p.modalidad !== 'MESA') return false;
      if (sourceFilter.kind === 'LLEVAR' && p.modalidad !== 'LLEVAR') return false;
      if (
        sourceFilter.kind === 'VENDEDOR' &&
        p.vendedorNombre !== sourceFilter.nombre
      ) {
        return false;
      }

      if (dishFilter === 'SOPAS') {
        return !p.sopasServidas && p.items.some((it) => Boolean(it.sopaNombre));
      }
      if (dishFilter === 'SEGUNDOS') {
        return (
          !p.segundosServidos && p.items.some((it) => Boolean(it.segundoNombre))
        );
      }
      return true;
    });
  }, [pedidos, sourceFilter, dishFilter]);

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={styles.countWrap}>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filteredPedidos.length}</Text>
          </View>
          <Text style={styles.countText}>Pendientes</Text>
        </View>

        <View style={styles.voicePill}>
          <Ionicons
            name={voiceEnabled ? 'volume-high' : 'volume-mute'}
            size={18}
            color={voiceEnabled ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={styles.voiceLabel}>Voz</Text>
          <Switch
            value={voiceEnabled}
            onValueChange={setVoiceEnabled}
            trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
            thumbColor={voiceEnabled ? COLORS.primary : '#F4F4F5'}
          />
        </View>
      </View>

      {/* Filtro 1: Todos | Mesa | Para llevar | Personas (Feria) */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
        <TouchableOpacity
          style={[
            styles.filterChip,
            sourceFilter.kind === 'TODOS' && styles.filterChipActive,
          ]}
          onPress={() => setSourceFilter({ kind: 'TODOS' })}
        >
          <Text
            style={[
              styles.filterChipText,
              sourceFilter.kind === 'TODOS' && styles.filterChipTextActive,
            ]}
          >
            Todos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            sourceFilter.kind === 'MESA' && {
              backgroundColor: COLORS.info,
              borderColor: COLORS.info,
            },
          ]}
          onPress={() => setSourceFilter({ kind: 'MESA' })}
        >
          <Ionicons
            name="restaurant-outline"
            size={13}
            color={sourceFilter.kind === 'MESA' ? '#FFFFFF' : COLORS.info}
          />
          <Text
            style={[
              styles.filterChipText,
              sourceFilter.kind === 'MESA' && styles.filterChipTextActive,
            ]}
          >
            Mesa
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            sourceFilter.kind === 'LLEVAR' && styles.filterChipActive,
          ]}
          onPress={() => setSourceFilter({ kind: 'LLEVAR' })}
        >
          <Ionicons
            name="bag-handle-outline"
            size={13}
            color={sourceFilter.kind === 'LLEVAR' ? '#FFFFFF' : COLORS.primary}
          />
          <Text
            style={[
              styles.filterChipText,
              sourceFilter.kind === 'LLEVAR' && styles.filterChipTextActive,
            ]}
          >
            Para llevar
          </Text>
        </TouchableOpacity>

        {vendedoresFeria.map((nombre) => {
          const active =
            sourceFilter.kind === 'VENDEDOR' && sourceFilter.nombre === nombre;
          return (
            <TouchableOpacity
              key={nombre}
              style={[
                styles.filterChip,
                active && {
                  backgroundColor: COLORS.success,
                  borderColor: COLORS.success,
                },
              ]}
              onPress={() => setSourceFilter({ kind: 'VENDEDOR', nombre })}
            >
              <Ionicons
                name="person-outline"
                size={13}
                color={active ? '#FFFFFF' : COLORS.success}
              />
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
        </ScrollView>
      </View>

      {/* Filtro 2: Todos los platos | Solo Sopas | Solo Segundos */}
      <View style={styles.dishTabsRow}>
        {DISH_TABS.map((tab) => {
          const active = dishFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.dishTab, active && styles.dishTabActive]}
              onPress={() => setDishFilter(tab.key)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={tab.icon}
                size={14}
                color={active ? '#FFFFFF' : COLORS.textSecondary}
              />
              <Text
                style={[styles.dishTabText, active && styles.dishTabTextActive]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        style={styles.list}
        key={`cols-${numColumns}`}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
        data={filteredPedidos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshCola}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <View style={numColumns > 1 ? styles.gridItem : undefined}>
            <PedidoCard
              pedido={item}
              onDespachar={despacharPedido}
              onDespacharParcial={despacharParcial}
              dispatching={dispatchingId === item.id}
              dishFilter={dishFilter}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="checkmark-done" size={34} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyTitle}>Sin pedidos pendientes</Text>
            <Text style={styles.emptySubtitle}>
              No hay pedidos en esta vista o filtro.
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  topBar: {
    flexShrink: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  countWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countBadge: {
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countBadgeText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.primary,
  },
  countText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  voicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterWrap: {
    flexShrink: 0,
    marginTop: 4,
    marginBottom: 2,
  },
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dishTabsRow: {
    flexShrink: 0,
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  list: {
    flex: 1,
  },
  dishTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 999,
  },
  dishTabActive: {
    backgroundColor: COLORS.text,
  },
  dishTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dishTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    padding: 14,
    paddingBottom: 28,
  },
  columnWrapper: {
    gap: 12,
    alignItems: 'flex-start',
  },
  gridItem: {
    flex: 1,
  },
  emptyBox: {
    marginTop: 56,
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
