import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioOrmEntity } from '../../shared/database/entities/usuario.orm-entity';
import { CreateUsuarioDto } from './usuarios.dto';

const DEFAULT_USUARIOS = ['Vendedor 1', 'Vendedor 2'];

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
          DEFAULT_USUARIOS.map((nombre) => this.repo.create({ nombre })),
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
    const entity = this.repo.create({ nombre: dto.nombre.trim() });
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
