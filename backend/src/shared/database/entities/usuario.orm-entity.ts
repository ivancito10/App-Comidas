import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type RolUsuario = 'FERIA' | 'MESERO' | 'COCINERA';

@Entity('usuarios')
export class UsuarioOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 60 })
  nombre: string;

  @Column({ type: 'varchar', length: 20, default: 'MESERO' })
  rol: RolUsuario;

  @CreateDateColumn({ name: 'creado_en' })
  creadoEn: Date;
}
