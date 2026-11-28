import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type TipoReferencia = 'MESA' | 'CASERA';

@Entity('referencias')
export class ReferenciaOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  nombre: string;

  @Column({ type: 'varchar', length: 20 })
  tipo: TipoReferencia;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}
