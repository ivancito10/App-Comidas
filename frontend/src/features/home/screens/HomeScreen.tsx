import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import {
  ModalidadPedido,
  Plato,
  Referencia,
  TipoReferencia,
  Usuario,
  UsuarioRol,
} from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../../../theme/theme';

interface HomeScreenProps {
  mesas: Referencia[];
  caseras: Referencia[];
  usuarios: Usuario[];
  activeUsuario: Usuario;
  onSelectUsuario: (u: Usuario) => void;
  onAddUsuario: (nombre: string, rol: UsuarioRol) => Promise<void>;
  onRemoveUsuario: (id: string) => Promise<void>;
  onAddReferencia: (nombre: string, tipo: TipoReferencia) => Promise<void>;
  onRemoveReferencia: (id: string) => Promise<void>;
  onRefreshReferencias: () => Promise<void>;
  onNavigateRole: (role: 'VENDEDOR' | 'COCINA' | 'MENU') => void;
  onQuickOrder: (modalidad: ModalidadPedido, referencia?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  mesas,
  caseras,
  usuarios,
  activeUsuario,
  onSelectUsuario,
  onAddUsuario,
  onRemoveUsuario,
  onAddReferencia,
  onRemoveReferencia,
  onRefreshReferencias,
  onNavigateRole,
  onQuickOrder,
}) => {
  const [search, setSearch] = useState('');
  const [menuHoy, setMenuHoy] = useState<Plato[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [nuevaMesa, setNuevaMesa] = useState('');
  const [showAddMesa, setShowAddMesa] = useState(false);

  const [nuevaCasera, setNuevaCasera] = useState('');
  const [showAddCasera, setShowAddCasera] = useState(false);

  const [nuevoUsuario, setNuevoUsuario] = useState('');
  const [nuevoRol, setNuevoRol] = useState<UsuarioRol>('MESERO');
  const [showAddUsuario, setShowAddUsuario] = useState(false);

  const fetchMenu = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Plato[]>('/menu/hoy');
      setMenuHoy(data);
    } catch {
      // Sin conexión
    }
  }, []);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchMenu(), onRefreshReferencias()]);
    setRefreshing(false);
  };

  const handleAgregarMesa = async () => {
    const val = nuevaMesa.trim() || `Mesa ${mesas.length + 1}`;
    await onAddReferencia(val, 'MESA');
    setNuevaMesa('');
    setShowAddMesa(false);
  };

  const handleAgregarCasera = async () => {
    if (!nuevaCasera.trim()) {
      Alert.alert('Nombre requerido', 'Escribe el nombre o puesto de la casera/casero.');
      return;
    }
    await onAddReferencia(nuevaCasera.trim(), 'CASERA');
    setNuevaCasera('');
    setShowAddCasera(false);
  };

  const handleAgregarUsuario = async () => {
    if (!nuevoUsuario.trim()) {
      Alert.alert('Nombre requerido', 'Escribe el nombre del vendedor.');
      return;
    }
    await onAddUsuario(nuevoUsuario.trim(), nuevoRol);
    setNuevoUsuario('');
    setShowAddUsuario(false);
  };

  const q = search.trim().toLowerCase();

  const filteredMenu = useMemo(
    () =>
      q
        ? menuHoy.filter((p) => p.nombre.toLowerCase().includes(q))
        : menuHoy,
    [menuHoy, q],
  );

  const filteredMesas = useMemo(
    () =>
      q ? mesas.filter((m) => m.nombre.toLowerCase().includes(q)) : mesas,
    [mesas, q],
  );

  const filteredCaseras = useMemo(
    () =>
      q ? caseras.filter((c) => c.nombre.toLowerCase().includes(q)) : caseras,
    [caseras, q],
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
    >
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Buscador estilo Ember & Grill */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar plato, mesa o casera..."
            placeholderTextColor={COLORS.textMuted}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.filterBtn}
          onPress={() => onNavigateRole('MENU')}
          activeOpacity={0.8}
        >
          <Ionicons name="options-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Hero Banner oscuro estilo Ember & Grill */}
      <View style={styles.heroBanner}>
        <View style={styles.heroLeft}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>FERIA & MERCADO</Text>
          </View>
          <Text style={styles.heroTitle}>
            Sabor al{'\n'}
            <Text style={styles.heroTitleAccent}>Instante</Text>
          </Text>
          <Text style={styles.heroDesc}>
            Toma pedidos en segundos, organiza mesas, caseros y despacha en vivo.
          </Text>
          <TouchableOpacity
            style={styles.heroCta}
            onPress={() => onNavigateRole('VENDEDOR')}
            activeOpacity={0.85}
          >
            <Text style={styles.heroCtaText}>TOMAR PEDIDO</Text>
            <View style={styles.heroCtaCircle}>
              <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.heroRightGraphic}>
          <View style={styles.heroGlowCircle}>
            <Ionicons name="fast-food" size={56} color={COLORS.primary} />
          </View>
        </View>
      </View>

      {/* Accesos circulares estilo categorías */}
      <View style={styles.quickCirclesRow}>
        <TouchableOpacity
          style={styles.quickCircleItem}
          onPress={() => onNavigateRole('VENDEDOR')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickCircle, { backgroundColor: COLORS.primarySoft }]}>
            <Ionicons name="fast-food-outline" size={24} color={COLORS.primary} />
          </View>
          <Text style={styles.quickCircleLabel}>Vendedor</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickCircleItem}
          onPress={() => onNavigateRole('COCINA')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickCircle, { backgroundColor: COLORS.infoSoft }]}>
            <Ionicons name="flame-outline" size={24} color={COLORS.info} />
          </View>
          <Text style={styles.quickCircleLabel}>Cocina</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickCircleItem}
          onPress={() => onNavigateRole('MENU')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickCircle, { backgroundColor: COLORS.warningSoft }]}>
            <Ionicons name="restaurant-outline" size={24} color={COLORS.warning} />
          </View>
          <Text style={styles.quickCircleLabel}>Menú</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickCircleItem}
          onPress={() => setShowAddMesa((v) => !v)}
          activeOpacity={0.8}
        >
          <View style={[styles.quickCircle, { backgroundColor: COLORS.successSoft }]}>
            <Ionicons name="add-circle-outline" size={24} color={COLORS.success} />
          </View>
          <Text style={styles.quickCircleLabel}>+ Mesa</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickCircleItem}
          onPress={() => setShowAddCasera((v) => !v)}
          activeOpacity={0.8}
        >
          <View style={[styles.quickCircle, { backgroundColor: '#F3E8FF' }]}>
            <Ionicons name="person-add-outline" size={22} color="#7C3AED" />
          </View>
          <Text style={styles.quickCircleLabel}>+ Casera</Text>
        </TouchableOpacity>
      </View>

      {/* Sección Menú del Día en la pantalla principal */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Menú del Día</Text>
        <TouchableOpacity
          style={styles.viewAllBtn}
          onPress={() => onNavigateRole('MENU')}
        >
          <Text style={styles.viewAllText}>Editar todo</Text>
          <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {filteredMenu.length === 0 ? (
        <TouchableOpacity
          style={styles.emptyMenuCard}
          onPress={() => onNavigateRole('MENU')}
          activeOpacity={0.8}
        >
          <Ionicons name="restaurant-outline" size={26} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.emptyMenuTitle}>Sin platos activos hoy</Text>
            <Text style={styles.emptyMenuDesc}>
              Toca aquí para activar sopas y segundos en Menú del Día.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.menuScroll}
        >
          {filteredMenu.map((plato) => {
            const isSopa = plato.tipo === 'SOPA';
            return (
              <View key={plato.id} style={styles.menuCard}>
                <View style={styles.menuCardTop}>
                  <View
                    style={[
                      styles.menuTag,
                      {
                        backgroundColor: plato.agotado
                          ? COLORS.dangerSoft
                          : isSopa
                            ? COLORS.warningSoft
                            : COLORS.primarySoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.menuTagText,
                        {
                          color: plato.agotado
                            ? COLORS.danger
                            : isSopa
                              ? COLORS.warning
                              : COLORS.primaryDark,
                        },
                      ]}
                    >
                      {plato.agotado ? 'AGOTADO' : plato.tipo}
                    </Text>
                  </View>
                </View>

                <View style={styles.menuIconCenter}>
                  <Ionicons
                    name={isSopa ? 'cafe' : 'restaurant'}
                    size={30}
                    color={plato.agotado ? COLORS.textMuted : COLORS.primary}
                  />
                </View>

                <Text style={styles.menuCardName} numberOfLines={2}>
                  {plato.nombre}
                </Text>

                <View style={styles.menuCardBottom}>
                  <Text
                    style={[
                      styles.menuCardStatus,
                      { color: plato.agotado ? COLORS.danger : COLORS.success },
                    ]}
                  >
                    {plato.agotado ? 'Sin stock' : 'Disponible'}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.menuPlusBtn,
                      plato.agotado && { backgroundColor: COLORS.textMuted },
                    ]}
                    onPress={() => onNavigateRole('VENDEDOR')}
                    disabled={plato.agotado}
                  >
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Sección Usuarios / Vendedores en la feria */}
      <View style={styles.manageCard}>
        <View style={styles.manageHeader}>
          <View style={styles.manageTitleRow}>
            <View style={[styles.miniIcon, { backgroundColor: COLORS.warningSoft }]}>
              <Ionicons name="person" size={16} color={COLORS.warning} />
            </View>
            <Text style={styles.manageTitle}>
              Vendedor activo: {activeUsuario.nombre}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addToggleBtn, { backgroundColor: COLORS.warning }]}
            onPress={() => setShowAddUsuario((v) => !v)}
          >
            <Ionicons
              name={showAddUsuario ? 'close' : 'add'}
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.addToggleText}>
              {showAddUsuario ? 'Cerrar' : 'Agregar'}
            </Text>
          </TouchableOpacity>
        </View>

        {showAddUsuario && (
          <View style={styles.inlineAddRow}>
            <TextInput
              style={styles.inlineInput}
              value={nuevoUsuario}
              onChangeText={setNuevoUsuario}
              placeholder="Ej. María / Carlos"
              placeholderTextColor={COLORS.textMuted}
            />
            {(['FERIA', 'MESERO', 'COCINERA'] as UsuarioRol[]).map((rol) => (
              <TouchableOpacity key={rol} onPress={() => setNuevoRol(rol)} style={[styles.refPill, nuevoRol === rol && { backgroundColor: COLORS.primary }]}>
                <Text style={[styles.refPillText, nuevoRol === rol && { color: '#fff' }]}>{rol}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.inlineSaveBtn, { backgroundColor: COLORS.warning }]}
              onPress={handleAgregarUsuario}
            >
              <Text style={styles.inlineSaveText}>Guardar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.chipsWrap}>
          {usuarios.map((u) => {
            const isSelected = u.id === activeUsuario.id;
            return (
              <View
                key={u.id}
                style={[
                  styles.refPill,
                  {
                    backgroundColor: isSelected
                      ? COLORS.primary
                      : COLORS.warningSoft,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.refPillMain}
                  onPress={() => onSelectUsuario(u)}
                >
                  <Text
                    style={[
                      styles.refPillText,
                      { color: isSelected ? '#FFFFFF' : '#92400E' },
                    ]}
                  >
                    {isSelected ? `✓ ${u.nombre}` : u.nombre} · {u.rol}
                  </Text>
                </TouchableOpacity>
                {usuarios.length > 1 && (
                  <TouchableOpacity
                    style={styles.refRemoveBtn}
                    onPress={() => onRemoveUsuario(u.id)}
                  >
                    <Ionicons name="close" size={14} color={COLORS.danger} />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* Sección Mesas (Agregar / Quitar / Pedir) */}
      <View style={styles.manageCard}>
        <View style={styles.manageHeader}>
          <View style={styles.manageTitleRow}>
            <View style={[styles.miniIcon, { backgroundColor: COLORS.infoSoft }]}>
              <Ionicons name="restaurant" size={16} color={COLORS.info} />
            </View>
            <Text style={styles.manageTitle}>Mesas ({mesas.length})</Text>
          </View>
          <TouchableOpacity
            style={styles.addToggleBtn}
            onPress={() => setShowAddMesa((v) => !v)}
          >
            <Ionicons
              name={showAddMesa ? 'close' : 'add'}
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.addToggleText}>
              {showAddMesa ? 'Cerrar' : 'Agregar'}
            </Text>
          </TouchableOpacity>
        </View>

        {showAddMesa && (
          <View style={styles.inlineAddRow}>
            <TextInput
              style={styles.inlineInput}
              value={nuevaMesa}
              onChangeText={setNuevaMesa}
              placeholder={`Ej. Mesa ${mesas.length + 1}`}
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity style={styles.inlineSaveBtn} onPress={handleAgregarMesa}>
              <Text style={styles.inlineSaveText}>Guardar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.chipsWrap}>
          {filteredMesas.map((m) => (
            <View key={m.id} style={styles.refPill}>
              <TouchableOpacity
                style={styles.refPillMain}
                onPress={() => onQuickOrder('MESA', m.nombre)}
              >
                <Text style={styles.refPillText}>{m.nombre}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.refRemoveBtn}
                onPress={() => onRemoveReferencia(m.id)}
              >
                <Ionicons name="close" size={14} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      {/* Sección Caseras / Caseros (Agregar / Quitar / Pedir) */}
      <View style={styles.manageCard}>
        <View style={styles.manageHeader}>
          <View style={styles.manageTitleRow}>
            <View style={[styles.miniIcon, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="people" size={16} color={COLORS.primary} />
            </View>
            <Text style={styles.manageTitle}>
              Caseras y Caseros ({caseras.length})
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addToggleBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => setShowAddCasera((v) => !v)}
          >
            <Ionicons
              name={showAddCasera ? 'close' : 'add'}
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.addToggleText}>
              {showAddCasera ? 'Cerrar' : 'Agregar'}
            </Text>
          </TouchableOpacity>
        </View>

        {showAddCasera && (
          <View style={styles.inlineAddRow}>
            <TextInput
              style={styles.inlineInput}
              value={nuevaCasera}
              onChangeText={setNuevaCasera}
              placeholder="Ej. Sra. Rosa / Don Juan"
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity
              style={[styles.inlineSaveBtn, { backgroundColor: COLORS.primary }]}
              onPress={handleAgregarCasera}
            >
              <Text style={styles.inlineSaveText}>Guardar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.chipsWrap}>
          {filteredCaseras.map((c) => (
            <View key={c.id} style={[styles.refPill, styles.caseraPill]}>
              <TouchableOpacity
                style={styles.refPillMain}
                onPress={() => onQuickOrder('FERIA', c.nombre)}
              >
                <Text style={[styles.refPillText, { color: COLORS.primaryDark }]}>
                  {c.nombre}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.refRemoveBtn}
                onPress={() => onRemoveReferencia(c.id)}
              >
                <Ionicons name="close" size={14} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  content: {
    padding: 16,
    paddingBottom: 60,
    gap: 16,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    padding: 0,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  heroBanner: {
    flexDirection: 'row',
    backgroundColor: '#1C1613',
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  heroLeft: {
    flex: 1,
    gap: 8,
    paddingRight: 10,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 28,
  },
  heroTitleAccent: {
    color: '#FB923C',
  },
  heroDesc: {
    fontSize: 12,
    color: '#D6D3D1',
    lineHeight: 17,
  },
  heroCta: {
    marginTop: 4,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 7,
    borderRadius: 999,
    ...SOFT_SHADOW,
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  heroCtaCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRightGraphic: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroGlowCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(249, 83, 30, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(249, 83, 30, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCirclesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  quickCircleItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  quickCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  quickCircleLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  menuScroll: {
    gap: 12,
    paddingVertical: 2,
  },
  menuCard: {
    width: 142,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  menuCardTop: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  menuTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  menuTagText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  menuIconCenter: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF8F5',
    borderRadius: 14,
  },
  menuCardName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    minHeight: 36,
  },
  menuCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuCardStatus: {
    fontSize: 11,
    fontWeight: '700',
  },
  menuPlusBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMenuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  emptyMenuTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyMenuDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  manageCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...CARD_SHADOW,
  },
  manageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  addToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.info,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addToggleText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  inlineAddRow: {
    flexDirection: 'row',
    gap: 8,
  },
  inlineInput: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: COLORS.text,
  },
  inlineSaveBtn: {
    backgroundColor: COLORS.info,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSaveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  refPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.infoSoft,
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
  },
  caseraPill: {
    backgroundColor: COLORS.primarySoft,
  },
  refPillMain: {
    paddingVertical: 2,
  },
  refPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
  },
  refRemoveBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
