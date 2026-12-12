import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { PedidoItemOrmEntity } from './pedido-item.orm-entity';

export type ModalidadPedido = 'MESA' | 'LLEVAR' | 'FERIA';
export type EstadoPedido = 'PENDIENTE' | 'DESPACHADO' | 'CANCELADO';
export type MetodoPago = 'EFECTIVO' | 'QR';

@Entity('pedidos')
export class PedidoOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  modalidad: ModalidadPedido;

  @Column({ name: 'ticket_numero', type: 'varchar', length: 40, nullable: true })
  ticketNumero: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  referencia: string | null;

  @Column({ name: 'vendedor_nombre', type: 'varchar', length: 60, nullable: true })
  vendedorNombre: string | null;

  @Column({ name: 'usuario_id', type: 'uuid', nullable: true })
  usuarioId: string | null;

  @Column({ name: 'total_calculado', type: 'double precision', default: 0 })
  totalCalculado: number;

  @Column({ name: 'total_final', type: 'double precision', default: 0 })
  totalFinal: number;

  @Column({ name: 'monto_pagado', type: 'double precision', nullable: true })
  montoPagado: number | null;

  @Column({ type: 'double precision', nullable: true })
  cambio: number | null;

  @Column({ type: 'boolean', default: false })
  pagado: boolean;

  @Column({ name: 'metodo_pago', type: 'varchar', length: 20, default: 'EFECTIVO' })
  metodoPago: MetodoPago;

  @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
  estado: EstadoPedido;

  @Column({ name: 'sopas_servidas', type: 'boolean', default: false })
  sopasServidas: boolean;

  @Column({ name: 'segundos_servidos', type: 'boolean', default: false })
  segundosServidos: boolean;

  @Column({ name: 'sopas_entregadas', type: 'boolean', default: false })
  sopasEntregadas: boolean;

  @Column({ name: 'segundos_entregados', type: 'boolean', default: false })
  segundosEntregados: boolean;

  @Column({ name: 'platos_recogidos', type: 'boolean', default: false })
  platosRecogidos: boolean;

  @Column({ name: 'recogido_por', type: 'varchar', length: 60, nullable: true })
  recogidoPor: string | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @OneToMany(() => PedidoItemOrmEntity, (item) => item.pedido, {
    cascade: true,
    eager: true,
  })
  items: PedidoItemOrmEntity[];
}
