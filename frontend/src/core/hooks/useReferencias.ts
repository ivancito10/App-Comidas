import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/axios.client';
import { Referencia, TipoReferencia } from '../../types/pedido.types';

const FALLBACK_MESAS: Referencia[] = [
  { id: 'local-m1', nombre: 'Mesa 1', tipo: 'MESA', usuarioId: null },
  { id: 'local-m2', nombre: 'Mesa 2', tipo: 'MESA', usuarioId: null },
  { id: 'local-m3', nombre: 'Mesa 3', tipo: 'MESA', usuarioId: null },
  { id: 'local-m4', nombre: 'Mesa 4', tipo: 'MESA', usuarioId: null },
];

export function useReferencias(usuarioId?: string) {
  const [referencias, setReferencias] = useState<Referencia[]>(FALLBACK_MESAS);
  const [loading, setLoading] = useState(false);

  const fetchReferencias = useCallback(async () => {
    setLoading(true);
    try {
      const params = usuarioId ? { usuarioId } : undefined;
      const { data } = await apiClient.get<Referencia[]>('/referencias', {
        params,
      });
      if (Array.isArray(data)) {
        setReferencias(data);
      }
    } catch {
      // Mantiene fallback local si el servidor aún no está conectado
    } finally {
      setLoading(false);
    }
  }, [usuarioId]);

  useEffect(() => {
    fetchReferencias();
  }, [fetchReferencias]);

  const addReferencia = useCallback(
    async (nombre: string, tipo: TipoReferencia) => {
      const clean = nombre.trim();
      if (!clean) return;
      try {
        const { data } = await apiClient.post<Referencia>('/referencias', {
          nombre: clean,
          tipo,
          usuarioId: tipo === 'CASERA' ? usuarioId ?? null : null,
        });
        setReferencias((prev) => [...prev, data]);
      } catch {
        setReferencias((prev) => [
          ...prev,
          {
            id: `local-${Date.now()}`,
            nombre: clean,
            tipo,
            usuarioId: tipo === 'CASERA' ? usuarioId ?? null : null,
          },
        ]);
      }
    },
    [usuarioId],
  );

  const removeReferencia = useCallback(async (id: string) => {
    setReferencias((prev) => prev.filter((r) => r.id !== id));
    if (id.startsWith('local-')) return;
    try {
      await apiClient.delete(`/referencias/${id}`);
    } catch {
      // Ignora error de red al borrar fallback
    }
  }, []);

  const mesas = useMemo(
    () => referencias.filter((r) => r.tipo === 'MESA'),
    [referencias],
  );
  const caseras = useMemo(
    () =>
      referencias.filter(
        (r) =>
          r.tipo === 'CASERA' &&
          (!usuarioId || r.usuarioId === usuarioId),
      ),
    [referencias, usuarioId],
  );

  return {
    mesas,
    caseras,
    loading,
    fetchReferencias,
    addReferencia,
    removeReferencia,
  };
}
