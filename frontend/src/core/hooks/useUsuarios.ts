import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../api/axios.client';
import { RolUsuario, Usuario } from '../../types/pedido.types';

const ACTIVE_USER_KEY = '@app_comida_active_usuario';
const FALLBACK_USUARIOS: Usuario[] = [
  { id: 'local-u1', nombre: 'Mesero', rol: 'MESERO' },
  { id: 'local-u2', nombre: 'Vendedor Feria', rol: 'FERIA' },
  { id: 'local-u3', nombre: 'Cocinera', rol: 'COCINERA' },
];

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>(FALLBACK_USUARIOS);
  const [activeUsuario, setActiveUsuarioState] = useState<Usuario>(
    FALLBACK_USUARIOS[0],
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);

  const fetchUsuarios = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Usuario[]>('/usuarios');
      if (Array.isArray(data) && data.length > 0) {
        const normalized = data.map((u) => ({
          ...u,
          rol: u.rol ?? 'MESERO',
        }));
        setUsuarios(normalized);
        const savedId = await AsyncStorage.getItem(ACTIVE_USER_KEY);
        if (savedId) {
          const matched = normalized.find((u) => u.id === savedId);
          if (matched) {
            setActiveUsuarioState(matched);
            setIsAuthenticated(true);
          }
        }
      }
    } catch {
      const savedId = await AsyncStorage.getItem(ACTIVE_USER_KEY);
      if (savedId) {
        const matched = FALLBACK_USUARIOS.find((u) => u.id === savedId);
        if (matched) {
          setActiveUsuarioState(matched);
          setIsAuthenticated(true);
        }
      }
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  const selectUsuario = useCallback(async (usuario: Usuario) => {
    setActiveUsuarioState(usuario);
    setIsAuthenticated(true);
    await AsyncStorage.setItem(ACTIVE_USER_KEY, usuario.id).catch(() => {});
  }, []);

  const logout = useCallback(async () => {
    setIsAuthenticated(false);
    await AsyncStorage.removeItem(ACTIVE_USER_KEY).catch(() => {});
  }, []);

  const addUsuario = useCallback(async (nombre: string, rol: RolUsuario) => {
    const clean = nombre.trim();
    if (!clean) return;
    try {
      const { data } = await apiClient.post<Usuario>('/usuarios', {
        nombre: clean,
        rol,
      });
      const created = { ...data, rol: data.rol ?? rol };
      setUsuarios((prev) => [...prev, created]);
      setActiveUsuarioState(created);
      setIsAuthenticated(true);
      await AsyncStorage.setItem(ACTIVE_USER_KEY, created.id).catch(() => {});
    } catch {
      const local: Usuario = {
        id: `local-u-${Date.now()}`,
        nombre: clean,
        rol,
      };
      setUsuarios((prev) => [...prev, local]);
      setActiveUsuarioState(local);
      setIsAuthenticated(true);
      await AsyncStorage.setItem(ACTIVE_USER_KEY, local.id).catch(() => {});
    }
  }, []);

  const removeUsuario = useCallback(
    async (id: string) => {
      setUsuarios((prev) => {
        const next = prev.filter((u) => u.id !== id);
        if (activeUsuario.id === id && next.length > 0) {
          setActiveUsuarioState(next[0]);
        }
        return next;
      });
      if (id.startsWith('local-')) return;
      try {
        await apiClient.delete(`/usuarios/${id}`);
      } catch {
        // Ignore network error
      }
    },
    [activeUsuario.id],
  );

  return {
    usuarios,
    activeUsuario,
    isAuthenticated,
    sessionLoading,
    fetchUsuarios,
    selectUsuario,
    logout,
    addUsuario,
    removeUsuario,
  };
}
