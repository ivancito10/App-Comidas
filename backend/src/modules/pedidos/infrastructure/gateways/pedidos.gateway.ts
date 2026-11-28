import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { NotifierPort } from '../../domain/ports/notifier.port';
import { Pedido } from '../../domain/entities/pedido.entity';
import { MenuNotifierPort } from '../../../menu/domain/ports/menu-notifier.port';
import { Plato } from '../../../menu/domain/entities/plato.entity';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class PedidosGateway implements NotifierPort, MenuNotifierPort {
  @WebSocketServer()
  server: Server;

  notifyNuevoPedido(pedido: Pedido): void {
    this.server?.emit('nuevo_pedido', pedido);
  }

  notifyPedidoDespachado(pedido: Pedido): void {
    this.server?.emit('pedido_despachado', pedido);
  }

  notifyPedidoActualizado(pedido: Pedido): void {
    this.server?.emit('pedido_actualizado', pedido);
  }

  notifyMenuActualizado(menuHoy: Plato[]): void {
    this.server?.emit('menu_actualizado', menuHoy);
  }
}
