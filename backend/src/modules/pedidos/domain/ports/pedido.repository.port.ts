import {
  Guarnicion,
  MetodoPago,
  ModalidadPedido,
  Pedido,
} from '../entities/pedido.entity';

export interface CreatePedidoInput {
  modalidad: ModalidadPedido;
  ticketNumero?: string | null;
  referencia: string | null;
  vendedorNombre?: string | null;
  usuarioId?: string | null;
  totalCalculado?: number;
  totalFinal?: number;
  montoPagado?: number | null;
  cambio?: number | null;
  pagado?: boolean;
  metodoPago?: MetodoPago;
  items: Array<{
    sopaId: string | null;
    segundoId: string | null;
    guarnicion: Guarnicion | null;
    presa?: string | null;
    notas: string[];
    cantidad: number;
    paraLlevar?: boolean;
  }>;
}

export interface CobrarPedidoInput {
  totalFinal: number;
  montoPagado: number | null;
  cambio: number | null;
  metodoPago?: MetodoPago;
}

export interface UpdatePedidoInput {
  modalidad?: ModalidadPedido;
  ticketNumero?: string | null;
  referencia?: string | null;
  totalCalculado?: number;
  totalFinal?: number;
  items?: CreatePedidoInput['items'];
}

export abstract class PedidoRepositoryPort {
  abstract create(input: CreatePedidoInput): Promise<Pedido>;
  abstract findPendientes(): Promise<Pedido[]>;
  abstract findToday(): Promise<Pedido[]>;
  abstract findCanceladosToday(): Promise<Pedido[]>;
  abstract findByDateRange(desde: Date, hasta: Date): Promise<Pedido[]>;
  abstract findById(id: string): Promise<Pedido | null>;
  abstract markDespachado(id: string): Promise<Pedido>;
  abstract deshacerDespacho(id: string): Promise<Pedido>;
  abstract despacharParcial(id: string, tipo: 'SOPA' | 'SEGUNDO'): Promise<Pedido>;
  abstract servirItem(pedidoId: string, itemId: string, servido?: boolean): Promise<Pedido>;
  abstract entregarParcial(id: string, tipo: 'SOPA' | 'SEGUNDO'): Promise<Pedido>;
  abstract cobrar(id: string, input: CobrarPedidoInput): Promise<Pedido>;
  abstract recogerPlatos(id: string, usuario: string): Promise<Pedido>;
  abstract updatePedido(id: string, input: UpdatePedidoInput): Promise<Pedido>;
  abstract cancelarPedido(id: string): Promise<Pedido>;
  abstract reactivarPedido(id: string): Promise<Pedido>;
  abstract marcarPlatosRecogidos(id: string, usuario: string): Promise<Pedido>;
  abstract countToday(): Promise<number>;
}
