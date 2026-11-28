import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ReferenciaOrmEntity,
  TipoReferencia,
} from '../../shared/database/entities/referencia.orm-entity';
import { CreateReferenciaDto } from './referencias.dto';

const DEFAULT_REFERENCIAS: Array<{ nombre: string; tipo: TipoReferencia }> = [
  { nombre: 'Mesa 1', tipo: 'MESA' },
  { nombre: 'Mesa 2', tipo: 'MESA' },
  { nombre: 'Mesa 3', tipo: 'MESA' },
  { nombre: 'Mesa 4', tipo: 'MESA' },
  { nombre: 'Mesa 5', tipo: 'MESA' },
  { nombre: 'Mesa 6', tipo: 'MESA' },
  { nombre: 'Puesto ropa', tipo: 'CASERA' },
  { nombre: 'Frente puesto', tipo: 'CASERA' },
  { nombre: 'Sra. chompa', tipo: 'CASERA' },
  { nombre: 'Esquina', tipo: 'CASERA' },
];

@Injectable()
export class ReferenciasService implements OnModuleInit {
  constructor(
    @InjectRepository(ReferenciaOrmEntity)
    private readonly repo: Repository<ReferenciaOrmEntity>,
  ) {}

  async onModuleInit() {
    try {
      const count = await this.repo.count();
      if (count === 0) {
        await this.repo.save(
          DEFAULT_REFERENCIAS.map((item) => this.repo.create(item)),
        );
      }
    } catch {
      // Ignore if DB is not ready during unit tests
    }
  }

  findAll(tipo?: TipoReferencia) {
    return this.repo.find({
      where: tipo ? { tipo } : undefined,
      order: { creadoEn: 'ASC', nombre: 'ASC' },
    });
  }

  create(dto: CreateReferenciaDto) {
    const entity = this.repo.create({
      nombre: dto.nombre.trim(),
      tipo: dto.tipo,
    });
    return this.repo.save(entity);
  }

  async remove(id: string) {
    const found = await this.repo.findOne({ where: { id } });
    if (!found) {
      throw new NotFoundException('Referencia no encontrada');
    }
    await this.repo.delete(id);
    return { deleted: true, id };
  }
}
