import { Pedido } from '../entities/pedido.entity';

export abstract class NotifierPort {
  abstract notifyNuevoPedido(pedido: Pedido): void;
  abstract notifyPedidoDespachado(pedido: Pedido): void;
  abstract notifyPedidoActualizado(pedido: Pedido): void;
}
