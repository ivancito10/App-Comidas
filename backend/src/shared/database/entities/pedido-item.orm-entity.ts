import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PedidoOrmEntity } from './pedido.orm-entity';
import { PlatoOrmEntity } from './plato.orm-entity';

export type Guarnicion = 'ARROZ' | 'FIDEO' | 'MIXTO';

@Entity('pedido_items')
export class PedidoItemOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'pedido_id', type: 'uuid' })
  pedidoId: string;

  @ManyToOne(() => PedidoOrmEntity, (pedido) => pedido.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pedido_id' })
  pedido: PedidoOrmEntity;

  @Column({ name: 'sopa_id', type: 'uuid', nullable: true })
  sopaId: string | null;

  @ManyToOne(() => PlatoOrmEntity, { nullable: true, eager: true })
  @JoinColumn({ name: 'sopa_id' })
  sopa: PlatoOrmEntity | null;

  @Column({ name: 'segundo_id', type: 'uuid', nullable: true })
  segundoId: string | null;

  @ManyToOne(() => PlatoOrmEntity, { nullable: true, eager: true })
  @JoinColumn({ name: 'segundo_id' })
  segundo: PlatoOrmEntity | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  guarnicion: Guarnicion | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  presa: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  notas: string[];

  @Column({ type: 'int', default: 1 })
  cantidad: number;

  @Column({ name: 'para_llevar', type: 'boolean', default: false })
  paraLlevar: boolean;

  @Column({ type: 'boolean', default: false })
  servido: boolean;
}
