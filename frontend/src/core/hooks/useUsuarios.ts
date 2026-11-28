import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../api/axios.client';
import { Usuario } from '../../types/pedido.types';

const ACTIVE_USER_KEY = '@app_comida_active_usuario';
const FALLBACK_USUARIOS: Usuario[] = [
  { id: 'local-u1', nombre: 'Vendedor 1' },
  { id: 'local-u2', nombre: 'Vendedor 2' },
];

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>(FALLBACK_USUARIOS);
  const [activeUsuario, setActiveUsuarioState] = useState<Usuario>(FALLBACK_USUARIOS[0]);

  const fetchUsuarios = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Usuario[]>('/usuarios');
      if (Array.isArray(data) && data.length > 0) {
        setUsuarios(data);
        const savedId = await AsyncStorage.getItem(ACTIVE_USER_KEY);
        const matched = data.find((u) => u.id === savedId) ?? data[0];
        setActiveUsuarioState(matched);
      }
    } catch {
      const savedName = await AsyncStorage.getItem(ACTIVE_USER_KEY);
      if (savedName) {
        const matched = FALLBACK_USUARIOS.find((u) => u.id === savedName);
        if (matched) setActiveUsuarioState(matched);
      }
    }
  }, []);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  const selectUsuario = useCallback(async (usuario: Usuario) => {
    setActiveUsuarioState(usuario);
    await AsyncStorage.setItem(ACTIVE_USER_KEY, usuario.id).catch(() => {});
  }, []);

  const addUsuario = useCallback(async (nombre: string) => {
    const clean = nombre.trim();
    if (!clean) return;
    try {
      const { data } = await apiClient.post<Usuario>('/usuarios', {
        nombre: clean,
      });
      setUsuarios((prev) => [...prev, data]);
      setActiveUsuarioState(data);
      await AsyncStorage.setItem(ACTIVE_USER_KEY, data.id).catch(() => {});
    } catch {
      const local: Usuario = { id: `local-u-${Date.now()}`, nombre: clean };
      setUsuarios((prev) => [...prev, local]);
      setActiveUsuarioState(local);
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
    fetchUsuarios,
    selectUsuario,
    addUsuario,
    removeUsuario,
  };
}
