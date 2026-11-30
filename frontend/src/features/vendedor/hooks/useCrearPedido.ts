import { useCallback, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { apiClient } from '../../../core/api/axios.client';
import { socketService } from '../../../core/socket/socket.service';
import { offlineQueueService } from '../../../core/storage/offline-queue.service';
import { CreatePedidoPayload, Pedido, Plato } from '../../../types/pedido.types';

export function useCrearPedido() {
  const [menuHoy, setMenuHoy] = useState<Plato[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [sending, setSending] = useState(false);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [lastReadyAlert, setLastReadyAlert] = useState<string | null>(null);

  const fetchMenu = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Plato[]>('/menu/hoy');
      setMenuHoy(data);
    } catch {
      // Keep last known menu if offline
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    const { remaining } = await offlineQueueService.flush();
    setPendingOfflineCount(remaining);
  }, []);

  useEffect(() => {
    fetchMenu();
    offlineQueueService.getQueue().then((q) => setPendingOfflineCount(q.length));

    const unsubMenu = socketService.onMenuActualizado((updatedMenu) => {
      setMenuHoy(updatedMenu);
    });

    const unsubDespachado = socketService.onPedidoDespachado((pedido: Pedido) => {
      const ref = pedido.referencia || pedido.modalidad;
      setLastReadyAlert(`Listo para entregar: ${pedido.modalidad} (${ref})`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    });

    const unsubSocketConn = socketService.onConnectionChange((connected) => {
      if (connected) {
        syncOfflineQueue();
        fetchMenu();
      }
    });

    const unsubNet = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected);
      setIsOnline(online);
      if (online) {
        syncOfflineQueue();
      }
    });

    return () => {
      unsubMenu();
      unsubDespachado();
      unsubSocketConn();
      unsubNet();
    };
  }, [fetchMenu, syncOfflineQueue]);

  const enviarPedido = async (
    payload: CreatePedidoPayload,
  ): Promise<{ mode: 'online' | 'offline'; pedido?: Pedido }> => {
    setSending(true);
    try {
      const { data } = await apiClient.post<Pedido>('/pedidos', payload);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      return { mode: 'online', pedido: data };
    } catch {
      const queue = await offlineQueueService.enqueue(payload);
      setPendingOfflineCount(queue.length);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      return { mode: 'offline' };
    } finally {
      setSending(false);
    }
  };

  const sopasDisponibles = menuHoy.filter((p) => p.tipo === 'SOPA' && p.activoHoy);
  const segundosDisponibles = menuHoy.filter(
    (p) => p.tipo === 'SEGUNDO' && p.activoHoy,
  );

  return {
    sopasDisponibles,
    segundosDisponibles,
    loadingMenu,
    sending,
    isOnline,
    pendingOfflineCount,
    lastReadyAlert,
    clearReadyAlert: () => setLastReadyAlert(null),
    enviarPedido,
    syncOfflineQueue,
    refreshMenu: fetchMenu,
  };
}
