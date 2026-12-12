import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

export type TipoPlato = 'SOPA' | 'SEGUNDO';

export interface PresaStock {
  nombre: string;
  cantidad: number;
}

@Entity('platos')
export class PlatoOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 20 })
  tipo: TipoPlato;

  @Column({ name: 'activo_hoy', type: 'boolean', default: false })
  activoHoy: boolean;

  @Column({ type: 'boolean', default: false })
  agotado: boolean;

  @Column({ name: 'precio_almuerzo', type: 'double precision', default: 15 })
  precioAlmuerzo: number;

  @Column({ name: 'precio_suelto', type: 'double precision', default: 12 })
  precioSuelto: number;

  @Column({ name: 'precio_almuerzo_feria', type: 'double precision', nullable: true, default: null })
  precioAlmuerzoFeria: number | null;

  @Column({ name: 'precio_suelto_feria', type: 'double precision', nullable: true, default: null })
  precioSueltoFeria: number | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  presas: PresaStock[];

  @Column({ name: 'cantidad_disponible', type: 'int', nullable: true, default: null })
  cantidadDisponible: number | null;
}
