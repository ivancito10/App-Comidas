import { io, Socket } from 'socket.io-client';
import { getServerUrl } from '../api/axios.client';
import { Pedido, Plato } from '../../types/pedido.types';

class SocketService {
  private socket: Socket | null = null;

  connect(url?: string): Socket {
    const rawTarget =
      url ??
      getServerUrl() ??
      process.env.EXPO_PUBLIC_API_URL ??
      'https://app-comidas-api.onrender.com';
    const targetUrl = rawTarget.trim().replace(/\/+$/, '');

    if (this.socket) {
      if (this.socket.connected) {
        return this.socket;
      }
      this.socket.disconnect();
    }

    this.socket = io(targetUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 5000,
    });

    return this.socket;
  }

  reconnect(url: string): Socket {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    return this.connect(url);
  }

  getSocket(): Socket {
    return this.socket ?? this.connect();
  }

  onNuevoPedido(cb: (pedido: Pedido) => void): () => void {
    const sock = this.getSocket();
    sock.on('nuevo_pedido', cb);
    return () => sock.off('nuevo_pedido', cb);
  }

  onPedidoDespachado(cb: (pedido: Pedido) => void): () => void {
    const sock = this.getSocket();
    sock.on('pedido_despachado', cb);
    return () => sock.off('pedido_despachado', cb);
  }

  onPedidoActualizado(cb: (pedido: Pedido) => void): () => void {
    const sock = this.getSocket();
    sock.on('pedido_actualizado', cb);
    return () => sock.off('pedido_actualizado', cb);
  }

  onMenuActualizado(cb: (menu: Plato[]) => void): () => void {
    const sock = this.getSocket();
    sock.on('menu_actualizado', cb);
    return () => sock.off('menu_actualizado', cb);
  }

  onConnectionChange(cb: (connected: boolean) => void): () => void {
    const sock = this.getSocket();
    const handleConnect = () => cb(true);
    const handleDisconnect = () => cb(false);
    sock.on('connect', handleConnect);
    sock.on('disconnect', handleDisconnect);
    cb(sock.connected);
    return () => {
      sock.off('connect', handleConnect);
      sock.off('disconnect', handleDisconnect);
    };
  }
}

export const socketService = new SocketService();
