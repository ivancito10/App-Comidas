export type ModalidadPedido = 'MESA' | 'LLEVAR' | 'FERIA';
export type EstadoPedido = 'PENDIENTE' | 'DESPACHADO' | 'CANCELADO';
export type Guarnicion = 'ARROZ' | 'FIDEO' | 'MIXTO';
export type MetodoPago = 'EFECTIVO' | 'QR';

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
  paraLlevar?: boolean;
  servido?: boolean;
}

export class Pedido {
  constructor(
    public readonly id: string,
    public readonly modalidad: ModalidadPedido,
    public readonly referencia: string | null,
    public readonly estado: EstadoPedido,
    public readonly creadoEn: Date,
    public readonly items: PedidoItem[],
    public readonly vendedorNombre: string | null = null,
    public readonly totalCalculado: number = 0,
    public readonly totalFinal: number = 0,
    public readonly montoPagado: number | null = null,
    public readonly cambio: number | null = null,
    public readonly pagado: boolean = false,
    public readonly ticketNumero: string | null = null,
    public readonly sopasServidas: boolean = false,
    public readonly segundosServidos: boolean = false,
    public readonly usuarioId: string | null = null,
    public readonly platosRecogidos: boolean = false,
    public readonly recogidoPor: string | null = null,
    public readonly sopasEntregadas: boolean = false,
    public readonly segundosEntregados: boolean = false,
    public readonly metodoPago: MetodoPago = 'EFECTIVO',
  ) {
    if (!items || items.length === 0) {
      throw new Error('Un pedido debe tener al menos un plato');
    }
  }

  puedeDespacharse(): boolean {
    return this.estado === 'PENDIENTE';
  }
}
