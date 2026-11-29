import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, MoreThanOrEqual, Repository } from 'typeorm';
import { PedidoOrmEntity } from '../../../../shared/database/entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from '../../../../shared/database/entities/pedido-item.orm-entity';
import { PlatoOrmEntity } from '../../../../shared/database/entities/plato.orm-entity';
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
        presa: item.presa ?? null,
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
      row.ticketNumero ?? null,
      Boolean(row.sopasServidas),
      Boolean(row.segundosServidos),
    );
  }

  async create(input: CreatePedidoInput): Promise<Pedido> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const pedidoEntity = queryRunner.manager.create(PedidoOrmEntity, {
        modalidad: input.modalidad,
        ticketNumero: input.ticketNumero ?? null,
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

      // Descontar stock finito (presas y cantidadDisponible) dentro de la misma transacción
      for (const item of input.items) {
        if (item.sopaId) {
          const sopa = await queryRunner.manager.findOne(PlatoOrmEntity, {
            where: { id: item.sopaId },
          });
          if (
            sopa &&
            sopa.cantidadDisponible !== null &&
            sopa.cantidadDisponible !== undefined
          ) {
            if (sopa.cantidadDisponible < item.cantidad) {
              throw new BadRequestException(
                `Stock insuficiente de ${sopa.nombre} (quedan ${sopa.cantidadDisponible})`,
              );
            }
            const nextQty = sopa.cantidadDisponible - item.cantidad;
            await queryRunner.manager.update(
              PlatoOrmEntity,
              { id: sopa.id },
              {
                cantidadDisponible: nextQty,
                ...(nextQty === 0 ? { agotado: true } : {}),
              },
            );
          }
        }

        if (item.segundoId) {
          const plato = await queryRunner.manager.findOne(PlatoOrmEntity, {
            where: { id: item.segundoId },
          });
          if (plato) {
            let handledByPresas = false;
            if (
              item.presa &&
              Array.isArray(plato.presas) &&
              plato.presas.length > 0
            ) {
              const idx = plato.presas.findIndex(
                (p) =>
                  p.nombre.trim().toLowerCase() ===
                  item.presa!.trim().toLowerCase(),
              );
              if (idx >= 0) {
                handledByPresas = true;
                if (plato.presas[idx].cantidad < item.cantidad) {
                  throw new BadRequestException(
                    `Stock insuficiente de ${plato.presas[idx].nombre} en ${plato.nombre}`,
                  );
                }
                const nextPresas = [...plato.presas];
                nextPresas[idx] = {
                  ...nextPresas[idx],
                  cantidad: nextPresas[idx].cantidad - item.cantidad,
                };
                await queryRunner.manager.update(
                  PlatoOrmEntity,
                  { id: plato.id },
                  { presas: nextPresas },
                );
              }
            }

            if (
              !handledByPresas &&
              plato.cantidadDisponible !== null &&
              plato.cantidadDisponible !== undefined
            ) {
              if (plato.cantidadDisponible < item.cantidad) {
                throw new BadRequestException(
                  `Stock insuficiente de ${plato.nombre} (quedan ${plato.cantidadDisponible})`,
                );
              }
              const nextQty = plato.cantidadDisponible - item.cantidad;
              await queryRunner.manager.update(
                PlatoOrmEntity,
                { id: plato.id },
                {
                  cantidadDisponible: nextQty,
                  ...(nextQty === 0 ? { agotado: true } : {}),
                },
              );
            }
          }
        }
      }

      const itemEntities = input.items.map((item) =>
        queryRunner.manager.create(PedidoItemOrmEntity, {
          pedidoId: savedPedido.id,
          sopaId: item.sopaId,
          segundoId: item.segundoId,
          guarnicion: item.guarnicion,
          presa: item.presa ?? null,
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
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    return this.findByDateRange(startOfDay, endOfDay);
  }

  async findByDateRange(desde: Date, hasta: Date): Promise<Pedido[]> {
    const rows = await this.repo.find({
      where: { creadoEn: Between(desde, hasta) },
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
    await this.repo.update(
      { id },
      { estado: 'DESPACHADO', sopasServidas: true, segundosServidos: true },
    );
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async despacharParcial(
    id: string,
    tipo: 'SOPA' | 'SEGUNDO',
  ): Promise<Pedido> {
    const current = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });

    const nextSopas = tipo === 'SOPA' ? true : Boolean(current.sopasServidas);
    const nextSegundos =
      tipo === 'SEGUNDO' ? true : Boolean(current.segundosServidos);

    const hasSopas = (current.items ?? []).some((i) => Boolean(i.sopaId));
    const hasSegundos = (current.items ?? []).some((i) => Boolean(i.segundoId));

    const allServed =
      (!hasSopas || nextSopas) && (!hasSegundos || nextSegundos);

    await this.repo.update(
      { id },
      {
        sopasServidas: nextSopas,
        segundosServidos: nextSegundos,
        ...(allServed ? { estado: 'DESPACHADO' } : {}),
      },
    );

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
