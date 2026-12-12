import { useCallback, useEffect, useState } from 'react';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { apiClient } from '../../../core/api/axios.client';
import { socketService } from '../../../core/socket/socket.service';
import { Pedido } from '../../../types/pedido.types';

function formatPedidoSpeech(pedido: Pedido): string {
  const modLabel =
    pedido.modalidad === 'LLEVAR'
      ? 'para llevar'
      : pedido.modalidad === 'FERIA'
        ? 'de feria'
        : 'de mesa';

  const parts = pedido.items.map((item) => {
    const qty = item.cantidad > 1 ? `${item.cantidad} ` : '';
    const seg = item.segundoNombre
      ? `${item.segundoNombre}${item.guarnicion ? ` con ${item.guarnicion.toLowerCase()}` : ''}`
      : '';
    if (item.sopaNombre && seg) {
      return `${qty}${item.sopaNombre} y ${seg}`;
    }
    if (seg) {
      return `${qty}${seg}`;
    }
    if (item.sopaNombre) {
      return `${qty}${item.sopaNombre}`;
    }
    return `${qty}plato`;
  });

  const vendorPart = pedido.vendedorNombre ? ` de ${pedido.vendedorNombre}` : '';
  const refPart = pedido.referencia ? `, ${pedido.referencia}` : '';
  return `Nuevo pedido${vendorPart} ${modLabel}${refPart}: ${parts.join(', ')}`;
}

export function useColaCocina(usuarioId?: string, aislarUsuario = false) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const fetchCola = useCallback(async () => {
    try {
      const [hoyRes, canceladosRes] = await Promise.all([
        apiClient.get<Pedido[]>('/pedidos/hoy'),
        apiClient.get<Pedido[]>('/pedidos/cancelados').catch(() => ({ data: [] as Pedido[] })),
      ]);
      const merged = [...hoyRes.data, ...canceladosRes.data];
      setPedidos(aislarUsuario ? merged.filter((p) => p.usuarioId === usuarioId) : merged);
    } catch {
      // Keep existing state on network hiccup
    } finally {
      setLoading(false);
    }
  }, [usuarioId, aislarUsuario]);

  useEffect(() => {
    fetchCola();

    const unsubNuevo = socketService.onNuevoPedido((pedido) => {
      if (aislarUsuario && pedido.usuarioId !== usuarioId) return;
      setPedidos((prev) => {
        if (prev.some((p) => p.id === pedido.id)) return prev;
        return [...prev, pedido];
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      if (voiceEnabled) {
        Speech.speak(formatPedidoSpeech(pedido), { language: 'es-ES', rate: 1.0 });
      }
    });

    const unsubDespachado = socketService.onPedidoDespachado((pedido) => {
      setPedidos((prev) => prev.some((p) => p.id === pedido.id)
        ? prev.map((p) => p.id === pedido.id ? pedido : p)
        : [...prev, pedido]);
    });

    const unsubActualizado = socketService.onPedidoActualizado((pedido) => {
      if (aislarUsuario && pedido.usuarioId !== usuarioId) return;
      setPedidos((prev) =>
        prev.some((p) => p.id === pedido.id)
          ? prev.map((p) => (p.id === pedido.id ? pedido : p))
          : [...prev, pedido],
      );
    });

    const unsubConn = socketService.onConnectionChange((connected) => {
      if (connected) {
        fetchCola();
      }
    });

    return () => {
      unsubNuevo();
      unsubDespachado();
      unsubActualizado();
      unsubConn();
    };
  }, [fetchCola, voiceEnabled, aislarUsuario, usuarioId]);

  const despacharPedido = async (id: string) => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${id}/despachar`);
      setPedidos((prev) => prev.map((p) => p.id === id ? data : p));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const deshacerDespacho = async (id: string) => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${id}/deshacer-despacho`);
      setPedidos((prev) => prev.map((p) => (p.id === id ? data : p)));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const cancelarPedido = async (id: string) => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${id}/cancelar`);
      setPedidos((prev) => prev.map((p) => (p.id === id ? data : p)));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const reactivarPedido = async (id: string) => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(`/pedidos/${id}/reactivar`);
      setPedidos((prev) => prev.map((p) => (p.id === id ? data : p)));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const despacharParcial = async (id: string, tipo: 'SOPA' | 'SEGUNDO') => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(
        `/pedidos/${id}/despachar-parcial`,
        { tipo },
      );
      setPedidos((prev) => {
        return prev.map((p) => (p.id === data.id ? data : p));
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const entregarParcial = async (id: string, tipo: 'SOPA' | 'SEGUNDO') => {
    setDispatchingId(id);
    try {
      const { data } = await apiClient.patch<Pedido>(
        `/pedidos/${id}/entregar-parcial`,
        { tipo },
      );
      setPedidos((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  const servirItem = async (pedidoId: string, itemId: string, servido = true) => {
    setDispatchingId(pedidoId);
    try {
      const { data } = await apiClient.patch<Pedido>(
        `/pedidos/${pedidoId}/items/${itemId}/servido`,
        { servido },
      );
      setPedidos((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } finally {
      setDispatchingId(null);
    }
  };

  return {
    pedidos,
    loading,
    voiceEnabled,
    setVoiceEnabled,
    dispatchingId,
    despacharPedido,
    deshacerDespacho,
    cancelarPedido,
    reactivarPedido,
    despacharParcial,
    servirItem,
    entregarParcial,
    refreshCola: fetchCola,
  };
}
