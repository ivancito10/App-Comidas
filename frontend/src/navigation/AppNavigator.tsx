import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Ionicons } from '@expo/vector-icons';
import { loadServerUrl, setServerUrl } from '../core/api/axios.client';
import { socketService } from '../core/socket/socket.service';
import { useReferencias } from '../core/hooks/useReferencias';
import { useUsuarios } from '../core/hooks/useUsuarios';
import { EditarPedidoModal } from '../components/EditarPedidoModal';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { TomaPedidoScreen } from '../features/vendedor/screens/TomaPedidoScreen';
import { DespachoScreen } from '../features/cocina/screens/DespachoScreen';
import { ConfigurarMenuScreen } from '../features/menu-diario/screens/ConfigurarMenuScreen';
import { CajaScreen } from '../features/caja/screens/CajaScreen';
import { ModalidadPedido, Pedido } from '../types/pedido.types';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../theme/theme';

type AppRole = 'HOME' | 'VENDEDOR' | 'COCINA' | 'MENU' | 'CAJA';

const DRAWER_LINKS: Array<{
  role: AppRole;
  label: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    role: 'HOME',
    label: 'Inicio',
    desc: 'Menú del día, mesas y caseras',
    icon: 'home-outline',
  },
  {
    role: 'VENDEDOR',
    label: 'Modo Vendedor',
    desc: 'Tomar pedido rápido',
    icon: 'fast-food-outline',
  },
  {
    role: 'COCINA',
    label: 'Cocina y Despacho',
    desc: 'Cola en vivo y voz',
    icon: 'flame-outline',
  },
  {
    role: 'CAJA',
    label: 'Caja y Ventas',
    desc: 'Cobros, cambio y total del día',
    icon: 'wallet-outline',
  },
  {
    role: 'MENU',
    label: 'Menú del Día',
    desc: 'Activar platos, precios y stock',
    icon: 'restaurant-outline',
  },
];

export const AppNavigator: React.FC = () => {
  const [role, setRole] = useState<AppRole>('HOME');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [serverInput, setServerInput] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [meseroModoCocinera, setMeseroModoCocinera] = useState(false);

  const [quickModalidad, setQuickModalidad] = useState<ModalidadPedido>('MESA');
  const [quickRef, setQuickRef] = useState('');
  const [editingPedido, setEditingPedido] = useState<Pedido | null>(null);
  const [isLandscapeLocked, setIsLandscapeLocked] = useState(false);
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const handleToggleOrientation = async () => {
    if (Platform.OS === 'web') return;
    try {
      if (isLandscape || isLandscapeLocked) {
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP,
        );
        setIsLandscapeLocked(false);
      } else {
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE,
        );
        setIsLandscapeLocked(true);
      }
    } catch {
      // Ignore on unsupported devices
    }
  };

  const {
    usuarios,
    activeUsuario,
    isAuthenticated,
    sessionLoading,
    fetchUsuarios,
    selectUsuario,
    logout,
    addUsuario,
    removeUsuario,
  } = useUsuarios();

  const handleLogout = async () => {
    setDrawerOpen(false);
    setMeseroModoCocinera(false);
    setEditingPedido(null);
    await logout();
  };

  const { mesas, caseras, fetchReferencias, addReferencia, removeReferencia } = useReferencias(activeUsuario.id);
  const effectiveRole = activeUsuario.rol === 'MESERO' && meseroModoCocinera ? 'COCINERA' : activeUsuario.rol;
  const allowedLinks: AppRole[] = effectiveRole === 'FERIA'
    ? ['HOME', 'VENDEDOR', 'COCINA', 'CAJA']
    : effectiveRole === 'COCINERA'
      ? ['COCINA', 'MENU']
      : ['HOME', 'MENU', 'VENDEDOR', 'COCINA', 'CAJA'];

  useEffect(() => {
    if (!allowedLinks.includes(role)) setRole(allowedLinks[0]);
  }, [effectiveRole, role]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    loadServerUrl().then((url) => {
      setServerInput(url);
      socketService.connect(url);
      unsub = socketService.onConnectionChange(setSocketConnected);
    });
    return () => {
      unsub?.();
    };
  }, []);

  const handleSaveServer = async () => {
    if (!serverInput.trim()) return;
    const saved = await setServerUrl(serverInput);
    socketService.reconnect(saved);
    setSettingsOpen(false);
    fetchReferencias();
    fetchUsuarios();
  };

  const handleQuickOrder = (modalidad: ModalidadPedido, referencia = '') => {
    setEditingPedido(null);
    setQuickModalidad(activeUsuario.rol === 'FERIA' ? 'FERIA' : modalidad);
    setQuickRef(referencia);
    setRole('VENDEDOR');
  };

  const handleEditPedido = (pedido: Pedido) => {
    setEditingPedido(pedido);
  };

  const headerSubtitle =
    role === 'HOME'
      ? 'FERIA Y MERCADO'
      : role === 'VENDEDOR'
        ? 'MODO VENDEDOR'
        : role === 'COCINA'
          ? 'COCINA • EN VIVO'
          : role === 'CAJA'
            ? 'CAJA Y VENTAS'
            : 'MENÚ DEL DÍA';

  const settingsModal = (
    <Modal visible={settingsOpen} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalIconWrap}>
              <Ionicons
                name="server-outline"
                size={22}
                color={COLORS.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Servidor NestJS</Text>
              <Text style={styles.modalHint}>
                Dominio o IP local en la feria (ej. http://192.168.1.50:3000)
              </Text>
            </View>
          </View>

          <TextInput
            style={styles.modalInput}
            value={serverInput}
            onChangeText={setServerInput}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://192.168.1.100:3000"
            placeholderTextColor={COLORS.textMuted}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancel}
              onPress={() => setSettingsOpen(false)}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalSave}
              onPress={handleSaveServer}
            >
              <Text style={styles.modalSaveText}>Guardar conexión</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (sessionLoading) {
    return (
      <SafeAreaView style={styles.loadingRoot} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen
          usuarios={usuarios}
          loading={sessionLoading}
          onSelectUsuario={(u) => void selectUsuario(u)}
          onAddUsuario={addUsuario}
          onRefreshUsuarios={fetchUsuarios}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        {settingsModal}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.screenRoot} edges={['top', 'bottom']}>
      {/* Header unificado con hamburguesa a la izquierda en TODAS las pantallas */}
      <View style={styles.navBar}>
        <TouchableOpacity
          style={styles.hamburgerBtn}
          onPress={() => setDrawerOpen(true)}
          activeOpacity={0.75}
        >
          <Ionicons name="menu" size={24} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.brandCenter}>
          <View style={styles.brandRow}>
            <Ionicons name="flame" size={16} color={COLORS.primary} />
            <Text style={styles.brandTitle}>APP COMIDA</Text>
          </View>
          <Text style={styles.brandSubtitle}>{headerSubtitle}</Text>
        </View>

        <View style={styles.rightActions}>
          {activeUsuario.rol === 'MESERO' && (
            <TouchableOpacity style={styles.iconBtn} onPress={() => setMeseroModoCocinera((value) => !value)} activeOpacity={0.75}>
              <Text style={{ color: COLORS.primary, fontSize: 10, fontWeight: '800' }}>{meseroModoCocinera ? 'MESERO' : 'MODO COCINA'}</Text>
            </TouchableOpacity>
          )}
          {Platform.OS !== 'web' && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={handleToggleOrientation}
              activeOpacity={0.75}
            >
              <Ionicons
                name={
                  isLandscape
                    ? 'phone-portrait-outline'
                    : 'phone-landscape-outline'
                }
                size={20}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setRole('COCINA')}
            activeOpacity={0.75}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={COLORS.text}
            />
            <View
              style={[
                styles.liveDot,
                {
                  backgroundColor: socketConnected
                    ? COLORS.success
                    : COLORS.danger,
                },
              ]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setSettingsOpen(true)}
            activeOpacity={0.75}
          >
            <Ionicons
              name="settings-outline"
              size={20}
              color={COLORS.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutHeaderBtn}
            onPress={() => void handleLogout()}
            activeOpacity={0.75}
          >
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.logoutHeaderText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Contenido de pantalla */}
      <View style={styles.screenBody}>
        {role === 'HOME' && (
          <HomeScreen
            mesas={mesas}
            caseras={caseras}
            usuarios={usuarios}
            activeUsuario={activeUsuario}
            onSelectUsuario={selectUsuario}
            onAddUsuario={addUsuario}
            onRemoveUsuario={removeUsuario}
            onAddReferencia={addReferencia}
            onRemoveReferencia={removeReferencia}
            onRefreshReferencias={fetchReferencias}
            onNavigateRole={(r) => setRole(r)}
            onQuickOrder={handleQuickOrder}
          />
        )}
        {role === 'VENDEDOR' && (
          <TomaPedidoScreen
            mesas={mesas}
            caseras={caseras}
            vendedorNombre={activeUsuario.nombre}
            usuarioRol={effectiveRole}
            usuarioId={activeUsuario.id.startsWith('local-') ? undefined : activeUsuario.id}
            initialModalidad={quickModalidad}
            initialReferencia={quickRef}
            editingPedido={editingPedido}
            onClearEditing={() => setEditingPedido(null)}
            onOrderSubmitted={() => setRole('COCINA')}
          />
        )}
        {role === 'COCINA' && (
          <DespachoScreen
            usuarioId={activeUsuario.id}
            usuarioNombre={activeUsuario.nombre}
            aislarUsuario={activeUsuario.rol === 'FERIA'}
            canDispatch={effectiveRole === 'COCINERA'}
            canManageOrders={activeUsuario.rol !== 'COCINERA'}
            showFeriaFilter={effectiveRole !== 'FERIA'}
            onEditPedido={activeUsuario.rol !== 'COCINERA' ? handleEditPedido : undefined}
          />
        )}
        {role === 'CAJA' && (
          <CajaScreen
            usuarioId={activeUsuario.id}
            aislarUsuario={activeUsuario.rol === 'FERIA'}
            usuarioNombre={activeUsuario.nombre}
            puedeRecogerPlatos={effectiveRole === 'FERIA'}
            onEditPedido={handleEditPedido}
          />
        )}
        {role === 'MENU' && <ConfigurarMenuScreen />}
      </View>

      {/* Bottom Tab Bar estilo Ember & Grill */}
      <View style={styles.bottomBar}>
        {effectiveRole !== 'COCINERA' && <TouchableOpacity
          style={styles.bottomTab}
          onPress={() => setRole('HOME')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={role === 'HOME' ? 'home' : 'home-outline'}
            size={21}
            color={role === 'HOME' ? COLORS.primary : COLORS.textMuted}
          />
          <Text
            style={[
              styles.bottomTabLabel,
              role === 'HOME' && styles.bottomTabLabelActive,
            ]}
          >
            Inicio
          </Text>
        </TouchableOpacity>}

        {effectiveRole !== 'FERIA' && <TouchableOpacity
          style={styles.bottomTab}
          onPress={() => setRole('MENU')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={role === 'MENU' ? 'grid' : 'grid-outline'}
            size={21}
            color={role === 'MENU' ? COLORS.primary : COLORS.textMuted}
          />
          <Text
            style={[
              styles.bottomTabLabel,
              role === 'MENU' && styles.bottomTabLabelActive,
            ]}
          >
            Menú
          </Text>
        </TouchableOpacity>}

        {effectiveRole !== 'COCINERA' && <TouchableOpacity
          style={styles.centerOrderWrap}
          onPress={() => handleQuickOrder('MESA', '')}
          activeOpacity={0.85}
        >
          <View style={styles.centerOrderBtn}>
            <Ionicons name="fast-food" size={24} color="#FFFFFF" />
          </View>
          <Text
            style={[
              styles.bottomTabLabel,
              role === 'VENDEDOR' && styles.bottomTabLabelActive,
            ]}
          >
            Pedir
          </Text>
        </TouchableOpacity>}

        <TouchableOpacity
          style={styles.bottomTab}
          onPress={() => setRole('COCINA')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={role === 'COCINA' ? 'flame' : 'flame-outline'}
            size={21}
            color={role === 'COCINA' ? COLORS.primary : COLORS.textMuted}
          />
          <Text
            style={[
              styles.bottomTabLabel,
              role === 'COCINA' && styles.bottomTabLabelActive,
            ]}
          >
            Cocina
          </Text>
        </TouchableOpacity>

        {effectiveRole !== 'COCINERA' && <TouchableOpacity
          style={styles.bottomTab}
          onPress={() => setRole('CAJA')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={role === 'CAJA' ? 'wallet' : 'wallet-outline'}
            size={21}
            color={role === 'CAJA' ? COLORS.primary : COLORS.textMuted}
          />
          <Text
            style={[
              styles.bottomTabLabel,
              role === 'CAJA' && styles.bottomTabLabelActive,
            ]}
          >
            Caja
          </Text>
        </TouchableOpacity>}
      </View>

      {/* Menú Hamburguesa Lateral (Drawer) */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerLogo}>
                <Ionicons name="flame" size={24} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerTitle}>App Comida</Text>
                <Text style={styles.drawerSub}>
                  {activeUsuario.nombre} • {socketConnected ? 'En vivo' : 'Offline'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerLinks}>
              {DRAWER_LINKS.filter((item) => allowedLinks.includes(item.role)).map((item) => {
                const active = role === item.role;
                return (
                  <TouchableOpacity
                    key={item.role}
                    style={[
                      styles.drawerItem,
                      active && styles.drawerItemActive,
                    ]}
                    onPress={() => {
                      setRole(item.role);
                      setDrawerOpen(false);
                    }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={21}
                      color={active ? COLORS.primary : COLORS.textSecondary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.drawerItemTitle,
                          active && styles.drawerItemTitleActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.drawerItemDesc}>{item.desc}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.drawerServerBtn}
              onPress={() => {
                setDrawerOpen(false);
                setSettingsOpen(true);
              }}
            >
              <Ionicons
                name="settings-outline"
                size={18}
                color={COLORS.textSecondary}
              />
              <Text style={styles.drawerServerText} numberOfLines={1}>
                IP: {serverInput || 'Configurar'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerLogoutBtn}
              onPress={() => void handleLogout()}
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
              <Text style={styles.drawerLogoutText}>Cerrar sesión</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>

      {/* Modal IP Servidor */}
      {settingsModal}

      {/* Modal Editar Pedido (Cocina y Caja sin salir de la vista) */}
      <EditarPedidoModal
        visible={Boolean(editingPedido)}
        pedido={editingPedido}
        mesas={mesas}
        caseras={caseras}
        usuarioRol={effectiveRole}
        onClose={() => setEditingPedido(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FAF8F5',
  },
  screenBody: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FAF8F5',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  hamburgerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  brandCenter: {
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  brandSubtitle: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  liveDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  centerOrderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: -22,
    gap: 3,
  },
  centerOrderBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.surface,
    ...SOFT_SHADOW,
  },
  bottomTabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  bottomTabLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(24,24,27,0.45)',
  },
  drawerPanel: {
    width: '78%',
    maxWidth: 310,
    backgroundColor: COLORS.surface,
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  drawerLogo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  drawerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  drawerLinks: {
    flex: 1,
    paddingTop: 16,
    gap: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
  },
  drawerItemActive: {
    backgroundColor: COLORS.primarySoft,
  },
  drawerItemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  drawerItemTitleActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
  drawerItemDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  drawerServerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  drawerServerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    gap: 14,
    ...CARD_SHADOW,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  modalCancel: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalCancelText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  modalSave: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  loadingRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF8F5',
  },
  logoutHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutHeaderText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  drawerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 8,
  },
  drawerLogoutText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
