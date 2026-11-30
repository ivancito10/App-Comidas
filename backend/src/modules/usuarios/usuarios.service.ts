import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RolUsuario,
  UsuarioOrmEntity,
} from '../../shared/database/entities/usuario.orm-entity';
import { CreateUsuarioDto } from './usuarios.dto';

const DEFAULT_USUARIOS: Array<{ nombre: string; rol: RolUsuario }> = [
  { nombre: 'Mesero', rol: 'MESERO' },
  { nombre: 'Vendedor Feria', rol: 'FERIA' },
  { nombre: 'Cocinera', rol: 'COCINERA' },
];

@Injectable()
export class UsuariosService implements OnModuleInit {
  constructor(
    @InjectRepository(UsuarioOrmEntity)
    private readonly repo: Repository<UsuarioOrmEntity>,
  ) {}

  async onModuleInit() {
    try {
      const count = await this.repo.count();
      if (count === 0) {
        await this.repo.save(
          DEFAULT_USUARIOS.map((u) => this.repo.create(u)),
        );
      }
    } catch {
      // Ignore if DB not ready
    }
  }

  findAll() {
    return this.repo.find({
      order: { creadoEn: 'ASC', nombre: 'ASC' },
    });
  }

  create(dto: CreateUsuarioDto) {
    const entity = this.repo.create({
      nombre: dto.nombre.trim(),
      rol: dto.rol ?? 'MESERO',
    });
    return this.repo.save(entity);
  }

  async remove(id: string) {
    const found = await this.repo.findOne({ where: { id } });
    if (!found) {
      throw new NotFoundException('Usuario no encontrado');
    }
    await this.repo.delete(id);
    return { deleted: true, id };
  }
}
