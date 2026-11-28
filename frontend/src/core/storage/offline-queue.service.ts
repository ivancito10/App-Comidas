import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../api/axios.client';
import { CreatePedidoPayload, QueuedPedido } from '../../types/pedido.types';

const OFFLINE_QUEUE_KEY = '@app_comida:offline_queue';

class OfflineQueueService {
  private syncing = false;

  async getQueue(): Promise<QueuedPedido[]> {
    try {
      const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as QueuedPedido[]) : [];
    } catch {
      return [];
    }
  }

  async enqueue(payload: CreatePedidoPayload): Promise<QueuedPedido[]> {
    const queue = await this.getQueue();
    const entry: QueuedPedido = {
      localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      payload,
      createdAt: new Date().toISOString(),
    };
    const updated = [...queue, entry];
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updated));
    return updated;
  }

  async flush(): Promise<{ sent: number; remaining: number }> {
    if (this.syncing) {
      const q = await this.getQueue();
      return { sent: 0, remaining: q.length };
    }

    this.syncing = true;
    let sent = 0;
    try {
      const queue = await this.getQueue();
      if (queue.length === 0) {
        return { sent: 0, remaining: 0 };
      }

      const remaining: QueuedPedido[] = [];
      for (let i = 0; i < queue.length; i++) {
        try {
          await apiClient.post('/pedidos', queue[i].payload);
          sent++;
        } catch {
          // Stop on first network failure and keep remaining items in order
          remaining.push(...queue.slice(i));
          break;
        }
      }

      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
      return { sent, remaining: remaining.length };
    } finally {
      this.syncing = false;
    }
  }
}

export const offlineQueueService = new OfflineQueueService();
