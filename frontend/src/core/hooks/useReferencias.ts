import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/axios.client';
import { Referencia, TipoReferencia } from '../../types/pedido.types';

const FALLBACK_REFERENCIAS: Referencia[] = [
  { id: 'local-m1', nombre: 'Mesa 1', tipo: 'MESA' },
  { id: 'local-m2', nombre: 'Mesa 2', tipo: 'MESA' },
  { id: 'local-m3', nombre: 'Mesa 3', tipo: 'MESA' },
  { id: 'local-m4', nombre: 'Mesa 4', tipo: 'MESA' },
  { id: 'local-c1', nombre: 'Puesto ropa', tipo: 'CASERA' },
  { id: 'local-c2', nombre: 'Frente puesto', tipo: 'CASERA' },
  { id: 'local-c3', nombre: 'Sra. chompa', tipo: 'CASERA' },
  { id: 'local-c4', nombre: 'Esquina', tipo: 'CASERA' },
];

export function useReferencias() {
  const [referencias, setReferencias] = useState<Referencia[]>(FALLBACK_REFERENCIAS);
  const [loading, setLoading] = useState(false);

  const fetchReferencias = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<Referencia[]>('/referencias');
      if (Array.isArray(data) && data.length > 0) {
        setReferencias(data);
      }
    } catch {
      // Mantiene fallback local si el servidor aún no está conectado
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReferencias();
  }, [fetchReferencias]);

  const addReferencia = useCallback(async (nombre: string, tipo: TipoReferencia) => {
    const clean = nombre.trim();
    if (!clean) return;
    try {
      const { data } = await apiClient.post<Referencia>('/referencias', {
        nombre: clean,
        tipo,
      });
      setReferencias((prev) => [...prev, data]);
    } catch {
      // Fallback local si está sin conexión
      setReferencias((prev) => [
        ...prev,
        { id: `local-${Date.now()}`, nombre: clean, tipo },
      ]);
    }
  }, []);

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
    () => referencias.filter((r) => r.tipo === 'CASERA'),
    [referencias],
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
