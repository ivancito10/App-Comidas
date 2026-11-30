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

  @Column({ name: 'usuario_id', type: 'varchar', length: 64, nullable: true })
  usuarioId: string | null;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}
