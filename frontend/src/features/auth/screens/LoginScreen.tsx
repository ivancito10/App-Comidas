import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RolUsuario, Usuario } from '../../../types/pedido.types';
import { CARD_SHADOW, COLORS, SOFT_SHADOW } from '../../../theme/theme';

interface LoginScreenProps {
  usuarios: Usuario[];
  loading?: boolean;
  onSelectUsuario: (usuario: Usuario) => void;
  onAddUsuario: (nombre: string, rol: RolUsuario) => Promise<void> | void;
  onRefreshUsuarios: () => Promise<void> | void;
  onOpenSettings: () => void;
}

const ROLES_META: Record<
  RolUsuario,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  MESERO: {
    label: 'Mesero',
    color: COLORS.primaryDark,
    bg: COLORS.primarySoft,
    icon: 'restaurant-outline',
  },
  FERIA: {
    label: 'Feria',
    color: '#047857',
    bg: '#ECFDF5',
    icon: 'storefront-outline',
  },
  COCINERA: {
    label: 'Cocinera',
    color: '#B45309',
    bg: '#FEF3C7',
    icon: 'flame-outline',
  },
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  usuarios,
  loading = false,
  onSelectUsuario,
  onAddUsuario,
  onRefreshUsuarios,
  onOpenSettings,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [newNombre, setNewNombre] = useState('');
  const [newRol, setNewRol] = useState<RolUsuario>('MESERO');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!newNombre.trim() || creating) return;
    setCreating(true);
    try {
      await onAddUsuario(newNombre.trim(), newRol);
      setNewNombre('');
      setShowNewForm(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <Ionicons name="flame" size={20} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.brandTitle}>APP COMIDA</Text>
            <Text style={styles.brandSub}>INICIO DE SESIÓN</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => void onRefreshUsuarios()}
            activeOpacity={0.75}
          >
            <Ionicons name="refresh-outline" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={onOpenSettings}
            activeOpacity={0.75}
          >
            <Ionicons name="settings-outline" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>¿Quién está atendiendo?</Text>
          <Text style={styles.heroSubtitle}>
            Selecciona tu nombre para entrar directamente con tu rol asignado.
          </Text>
        </View>

        {loading && usuarios.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Cargando usuarios...</Text>
          </View>
        ) : (
          <View style={styles.userGrid}>
            {usuarios.map((u) => {
              const meta = ROLES_META[u.rol ?? 'MESERO'] ?? ROLES_META.MESERO;
              const initial = (u.nombre?.trim()[0] ?? 'U').toUpperCase();
              return (
                <TouchableOpacity
                  key={u.id}
                  style={styles.userCard}
                  onPress={() => onSelectUsuario(u)}
                  activeOpacity={0.82}
                >
                  <View style={[styles.avatar, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.avatarText, { color: meta.color }]}>
                      {initial}
                    </Text>
                  </View>

                  <View style={styles.userInfo}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {u.nombre}
                    </Text>
                    <View style={[styles.roleBadge, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={12} color={meta.color} />
                      <Text style={[styles.roleText, { color: meta.color }]}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.createSection}>
          <TouchableOpacity
            style={styles.toggleCreateBtn}
            onPress={() => setShowNewForm((prev) => !prev)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={showNewForm ? 'close-circle-outline' : 'person-add-outline'}
              size={18}
              color={COLORS.primaryDark}
            />
            <Text style={styles.toggleCreateText}>
              {showNewForm ? 'Cancelar nuevo usuario' : 'Agregar nuevo usuario'}
            </Text>
          </TouchableOpacity>

          {showNewForm && (
            <View style={styles.formCard}>
              <Text style={styles.formLabel}>Nombre</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. María, Carlos..."
                placeholderTextColor={COLORS.textMuted}
                value={newNombre}
                onChangeText={setNewNombre}
              />

              <Text style={styles.formLabel}>Rol</Text>
              <View style={styles.rolesRow}>
                {(['MESERO', 'FERIA', 'COCINERA'] as RolUsuario[]).map((r) => {
                  const active = newRol === r;
                  const meta = ROLES_META[r];
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.roleOption,
                        active && {
                          backgroundColor: meta.bg,
                          borderColor: meta.color,
                        },
                      ]}
                      onPress={() => setNewRol(r)}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={15}
                        color={active ? meta.color : COLORS.textSecondary}
                      />
                      <Text
                        style={[
                          styles.roleOptionText,
                          active && { color: meta.color },
                        ]}
                      >
                        {meta.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!newNombre.trim() || creating) && styles.submitBtnDisabled,
                ]}
                onPress={handleCreate}
                disabled={!newNombre.trim() || creating}
              >
                <Text style={styles.submitBtnText}>
                  {creating ? 'Creando...' : 'Crear e ingresar'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 16,
    gap: 16,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  heroCard: {
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 18,
    gap: 6,
    ...CARD_SHADOW,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D4D4D8',
    lineHeight: 19,
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  userGrid: {
    gap: 10,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SOFT_SHADOW,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '900',
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '800',
  },
  createSection: {
    marginTop: 4,
    gap: 10,
  },
  toggleCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  toggleCreateText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SOFT_SHADOW,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FAF8F5',
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  roleOptionText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  submitBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.55,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
