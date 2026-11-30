export type TipoPlato = 'SOPA' | 'SEGUNDO';
export type ModalidadPedido = 'MESA' | 'LLEVAR' | 'FERIA';
export type EstadoPedido = 'PENDIENTE' | 'DESPACHADO' | 'CANCELADO';
export type Guarnicion = 'ARROZ' | 'FIDEO' | 'MIXTO';
export type TipoReferencia = 'MESA' | 'CASERA';
export type RolUsuario = 'FERIA' | 'MESERO' | 'COCINERA';
export type UsuarioRol = RolUsuario;

export interface PresaStock {
  nombre: string;
  cantidad: number;
}

export interface Referencia {
  id: string;
  nombre: string;
  tipo: TipoReferencia;
  usuarioId?: string | null;
}

export interface Usuario {
  id: string;
  nombre: string;
  rol: RolUsuario;
}

export interface Plato {
  id: string;
  nombre: string;
  tipo: TipoPlato;
  activoHoy: boolean;
  agotado: boolean;
  precioAlmuerzo: number;
  precioSuelto: number;
  presas?: PresaStock[];
  cantidadDisponible?: number | null;
}

export interface PedidoItem {
  id?: string;
  sopaId: string | null;
  sopaNombre?: string | null;
  segundoId: string | null;
  segundoNombre?: string | null;
  guarnicion: Guarnicion | null;
  presa?: string | null;
  notas: string[];
  cantidad: number;
}

export interface Pedido {
  id: string;
  modalidad: ModalidadPedido;
  ticketNumero?: string | null;
  referencia: string | null;
  vendedorNombre?: string | null;
  usuarioId?: string;
  totalCalculado?: number;
  totalFinal?: number;
  montoPagado?: number | null;
  cambio?: number | null;
  pagado?: boolean;
  estado: EstadoPedido;
  sopasServidas?: boolean;
  segundosServidos?: boolean;
  platosRecogidos?: boolean;
  recogidoPor?: string | null;
  creadoEn: string;
  items: PedidoItem[];
}

export interface CreatePedidoPayload {
  modalidad: ModalidadPedido;
  ticketNumero?: string | null;
  referencia: string | null;
  vendedorNombre?: string | null;
  usuarioId?: string;
  totalCalculado?: number;
  totalFinal?: number;
  montoPagado?: number | null;
  cambio?: number | null;
  pagado?: boolean;
  items: Array<{
    sopaId: string | null;
    segundoId: string | null;
    guarnicion: Guarnicion | null;
    presa?: string | null;
    notas: string[];
    cantidad: number;
  }>;
}

export interface QueuedPedido {
  localId: string;
  payload: CreatePedidoPayload;
  createdAt: string;
}
