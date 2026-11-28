import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatoOrmEntity } from '../../../../shared/database/entities/plato.orm-entity';
import { Plato, TipoPlato } from '../../domain/entities/plato.entity';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';

const TIPICO_MENU: Array<{
  nombre: string;
  tipo: TipoPlato;
  precioAlmuerzo: number;
  precioSuelto: number;
}> = [
  { nombre: 'Sopa de Maní', tipo: 'SOPA', precioAlmuerzo: 0, precioSuelto: 6 },
  { nombre: 'Chairo Paceño', tipo: 'SOPA', precioAlmuerzo: 0, precioSuelto: 6 },
  { nombre: 'Milanesa de Carne', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Milanesa de Pollo', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Chorizo', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Falso Conejo', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Pollo Dorado', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Chicharrón de Pollo', tipo: 'SEGUNDO', precioAlmuerzo: 15, precioSuelto: 12 },
  { nombre: 'Medio Lomo', tipo: 'SEGUNDO', precioAlmuerzo: 16, precioSuelto: 12 },
  { nombre: 'Chicharrón de Chancho', tipo: 'SEGUNDO', precioAlmuerzo: 17, precioSuelto: 15 },
];

@Injectable()
export class PostgresMenuRepository extends MenuRepositoryPort implements OnModuleInit {
  constructor(
    @InjectRepository(PlatoOrmEntity)
    private readonly repo: Repository<PlatoOrmEntity>,
  ) {
    super();
  }

  async onModuleInit() {
    await this.seedDefaultsIfEmpty();
  }

  private toDomain(row: PlatoOrmEntity): Plato {
    return new Plato(
      row.id,
      row.nombre,
      row.tipo,
      row.activoHoy,
      row.agotado,
      Number(row.precioAlmuerzo ?? (row.tipo === 'SOPA' ? 0 : 15)),
      Number(row.precioSuelto ?? (row.tipo === 'SOPA' ? 6 : 12)),
    );
  }

  async findMenuHoy(): Promise<Plato[]> {
    const rows = await this.repo.find({
      where: { activoHoy: true },
      order: { tipo: 'ASC', nombre: 'ASC' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findCatalogo(): Promise<Plato[]> {
    const rows = await this.repo.find({
      order: { tipo: 'ASC', nombre: 'ASC' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findById(id: string): Promise<Plato | null> {
    const row = await this.repo.findOne({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async createPlato(
    nombre: string,
    tipo: TipoPlato,
    activoHoy = true,
    precioAlmuerzo = 15,
    precioSuelto = 12,
  ): Promise<Plato> {
    const entity = this.repo.create({
      nombre,
      tipo,
      activoHoy,
      agotado: false,
      precioAlmuerzo,
      precioSuelto,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async updatePrecios(
    id: string,
    precioAlmuerzo?: number,
    precioSuelto?: number,
  ): Promise<Plato> {
    const patch: Partial<PlatoOrmEntity> = {};
    if (precioAlmuerzo !== undefined) patch.precioAlmuerzo = precioAlmuerzo;
    if (precioSuelto !== undefined) patch.precioSuelto = precioSuelto;
    if (Object.keys(patch).length > 0) {
      await this.repo.update({ id }, patch);
    }
    const updated = await this.repo.findOneOrFail({ where: { id } });
    return this.toDomain(updated);
  }

  async setAgotado(id: string, agotado: boolean): Promise<Plato> {
    await this.repo.update({ id }, { agotado });
    const updated = await this.repo.findOneOrFail({ where: { id } });
    return this.toDomain(updated);
  }

  async setActivoHoy(id: string, activoHoy: boolean): Promise<Plato> {
    await this.repo.update({ id }, { activoHoy, ...(activoHoy ? { agotado: false } : {}) });
    const updated = await this.repo.findOneOrFail({ where: { id } });
    return this.toDomain(updated);
  }

  async seedDefaultsIfEmpty(): Promise<void> {
    const count = await this.repo.count();
    if (count > 0) return;

    await this.repo.save(
      TIPICO_MENU.map((d) =>
        this.repo.create({
          nombre: d.nombre,
          tipo: d.tipo,
          activoHoy: true,
          agotado: false,
          precioAlmuerzo: d.precioAlmuerzo,
          precioSuelto: d.precioSuelto,
        }),
      ),
    );
  }

  async seedTipicoMenu(): Promise<Plato[]> {
    const existing = await this.repo.find();
    const existingNames = new Set(existing.map((e) => e.nombre.trim().toLowerCase()));

    const missing = TIPICO_MENU.filter(
      (item) => !existingNames.has(item.nombre.trim().toLowerCase()),
    );

    if (missing.length > 0) {
      await this.repo.save(
        missing.map((d) =>
          this.repo.create({
            nombre: d.nombre,
            tipo: d.tipo,
            activoHoy: true,
            agotado: false,
            precioAlmuerzo: d.precioAlmuerzo,
            precioSuelto: d.precioSuelto,
          }),
        ),
      );
    }

    return this.findCatalogo();
  }
}
