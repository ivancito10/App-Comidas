import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, MoreThanOrEqual, Repository } from 'typeorm';
import { PedidoOrmEntity } from '../../../../shared/database/entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from '../../../../shared/database/entities/pedido-item.orm-entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import {
  CobrarPedidoInput,
  CreatePedidoInput,
  PedidoRepositoryPort,
} from '../../domain/ports/pedido.repository.port';

@Injectable()
export class PostgresPedidoRepository extends PedidoRepositoryPort {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(PedidoOrmEntity)
    private readonly repo: Repository<PedidoOrmEntity>,
  ) {
    super();
  }

  private toDomain(row: PedidoOrmEntity): Pedido {
    return new Pedido(
      row.id,
      row.modalidad,
      row.referencia,
      row.estado,
      row.creadoEn,
      (row.items ?? []).map((item) => ({
        id: item.id,
        sopaId: item.sopaId,
        sopaNombre: item.sopa?.nombre ?? null,
        segundoId: item.segundoId,
        segundoNombre: item.segundo?.nombre ?? null,
        guarnicion: item.guarnicion,
        notas: item.notas ?? [],
        cantidad: item.cantidad,
      })),
      row.vendedorNombre ?? null,
      Number(row.totalCalculado ?? 0),
      Number(row.totalFinal ?? 0),
      row.montoPagado !== null && row.montoPagado !== undefined
        ? Number(row.montoPagado)
        : null,
      row.cambio !== null && row.cambio !== undefined ? Number(row.cambio) : null,
      Boolean(row.pagado),
    );
  }

  async create(input: CreatePedidoInput): Promise<Pedido> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const pedidoEntity = queryRunner.manager.create(PedidoOrmEntity, {
        modalidad: input.modalidad,
        referencia: input.referencia,
        vendedorNombre: input.vendedorNombre ?? null,
        totalCalculado: input.totalCalculado ?? 0,
        totalFinal: input.totalFinal ?? 0,
        montoPagado: input.montoPagado ?? null,
        cambio: input.cambio ?? null,
        pagado: input.pagado ?? false,
        estado: 'PENDIENTE',
      });
      const savedPedido = await queryRunner.manager.save(pedidoEntity);

      const itemEntities = input.items.map((item) =>
        queryRunner.manager.create(PedidoItemOrmEntity, {
          pedidoId: savedPedido.id,
          sopaId: item.sopaId,
          segundoId: item.segundoId,
          guarnicion: item.guarnicion,
          notas: item.notas,
          cantidad: item.cantidad,
        }),
      );
      await queryRunner.manager.save(itemEntities);

      await queryRunner.commitTransaction();

      const full = await this.repo.findOneOrFail({
        where: { id: savedPedido.id },
        relations: ['items', 'items.sopa', 'items.segundo'],
      });
      return this.toDomain(full);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findPendientes(): Promise<Pedido[]> {
    const rows = await this.repo.find({
      where: { estado: 'PENDIENTE' },
      relations: ['items', 'items.sopa', 'items.segundo'],
      order: { creadoEn: 'ASC' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findToday(): Promise<Pedido[]> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const rows = await this.repo.find({
      where: { creadoEn: MoreThanOrEqual(startOfDay) },
      relations: ['items', 'items.sopa', 'items.segundo'],
      order: { creadoEn: 'DESC' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async cobrar(id: string, input: CobrarPedidoInput): Promise<Pedido> {
    await this.repo.update(
      { id },
      {
        totalFinal: input.totalFinal,
        montoPagado: input.montoPagado,
        cambio: input.cambio,
        pagado: true,
      },
    );
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async findById(id: string): Promise<Pedido | null> {
    const row = await this.repo.findOne({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return row ? this.toDomain(row) : null;
  }

  async markDespachado(id: string): Promise<Pedido> {
    await this.repo.update({ id }, { estado: 'DESPACHADO' });
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async countToday(): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return this.repo.count({
      where: {
        creadoEn: MoreThanOrEqual(startOfDay),
      },
    });
  }
}
