import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  DataSource,
  EntityManager,
  Not,
  Repository,
} from 'typeorm';
import { PedidoOrmEntity } from '../../../../shared/database/entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from '../../../../shared/database/entities/pedido-item.orm-entity';
import { PlatoOrmEntity } from '../../../../shared/database/entities/plato.orm-entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import {
  CobrarPedidoInput,
  CreatePedidoInput,
  PedidoRepositoryPort,
  UpdatePedidoInput,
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
        paraLlevar: Boolean(item.paraLlevar),
        servido: Boolean(item.servido),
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
      (row as any).usuarioId ?? null,
      Boolean(row.platosRecogidos),
      row.recogidoPor ?? null,
      Boolean(row.sopasEntregadas),
      Boolean(row.segundosEntregados),
      row.metodoPago ?? 'EFECTIVO',
    );
  }

  private async adjustStock(
    manager: EntityManager,
    items: Array<{
      sopaId: string | null;
      segundoId: string | null;
      presa?: string | null;
      cantidad: number;
    }>,
    direction: 'DEDUCT' | 'RESTORE',
  ): Promise<void> {
    const sign = direction === 'DEDUCT' ? -1 : 1;

    for (const item of items) {
      if (item.sopaId) {
        const sopa = await manager.findOne(PlatoOrmEntity, {
          where: { id: item.sopaId },
        });
        if (
          sopa &&
          sopa.cantidadDisponible !== null &&
          sopa.cantidadDisponible !== undefined
        ) {
          if (direction === 'DEDUCT' && sopa.cantidadDisponible < item.cantidad) {
            throw new BadRequestException(
              `Stock insuficiente de ${sopa.nombre} (quedan ${sopa.cantidadDisponible})`,
            );
          }
          const nextQty = Math.max(0, sopa.cantidadDisponible + sign * item.cantidad);
          await manager.update(
            PlatoOrmEntity,
            { id: sopa.id },
            {
              cantidadDisponible: nextQty,
              ...(nextQty === 0 ? { agotado: true } : { agotado: false }),
            },
          );
        }
      }

      if (item.segundoId) {
        const plato = await manager.findOne(PlatoOrmEntity, {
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
                p.nombre.trim().toLowerCase() === item.presa!.trim().toLowerCase(),
            );
            if (idx >= 0) {
              handledByPresas = true;
              if (direction === 'DEDUCT' && plato.presas[idx].cantidad < item.cantidad) {
                throw new BadRequestException(
                  `Stock insuficiente de ${plato.presas[idx].nombre} en ${plato.nombre}`,
                );
              }
              const nextPresas = [...plato.presas];
              nextPresas[idx] = {
                ...nextPresas[idx],
                cantidad: Math.max(
                  0,
                  nextPresas[idx].cantidad + sign * item.cantidad,
                ),
              };
              await manager.update(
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
            if (direction === 'DEDUCT' && plato.cantidadDisponible < item.cantidad) {
              throw new BadRequestException(
                `Stock insuficiente de ${plato.nombre} (quedan ${plato.cantidadDisponible})`,
              );
            }
            const nextQty = Math.max(
              0,
              plato.cantidadDisponible + sign * item.cantidad,
            );
            await manager.update(
              PlatoOrmEntity,
              { id: plato.id },
              {
                cantidadDisponible: nextQty,
                ...(nextQty === 0 ? { agotado: true } : { agotado: false }),
              },
            );
          }
        }
      }
    }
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
        metodoPago: input.metodoPago ?? 'EFECTIVO',
        estado: 'PENDIENTE',
      });
      const savedPedido = await queryRunner.manager.save(pedidoEntity);

      await this.adjustStock(queryRunner.manager, input.items, 'DEDUCT');

      const itemEntities = input.items.map((item) =>
        queryRunner.manager.create(PedidoItemOrmEntity, {
          pedidoId: savedPedido.id,
          sopaId: item.sopaId,
          segundoId: item.segundoId,
          guarnicion: item.guarnicion,
          presa: item.presa ?? null,
          notas: item.notas,
          cantidad: item.cantidad,
          paraLlevar: Boolean(item.paraLlevar),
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

  async updatePedido(id: string, input: UpdatePedidoInput): Promise<Pedido> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const existing = await queryRunner.manager.findOne(PedidoOrmEntity, {
        where: { id },
        relations: ['items'],
      });
      if (!existing) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (input.items && input.items.length > 0) {
        await this.adjustStock(queryRunner.manager, existing.items, 'RESTORE');
        await queryRunner.manager.delete(PedidoItemOrmEntity, { pedidoId: id });
        await this.adjustStock(queryRunner.manager, input.items, 'DEDUCT');

        const newEntities = input.items.map((item) =>
          queryRunner.manager.create(PedidoItemOrmEntity, {
            pedidoId: id,
            sopaId: item.sopaId,
            segundoId: item.segundoId,
            guarnicion: item.guarnicion,
            presa: item.presa ?? null,
            notas: item.notas,
            cantidad: item.cantidad,
            paraLlevar: Boolean(item.paraLlevar),
          }),
        );
        await queryRunner.manager.save(newEntities);
      }

      let recalculatedTotal: number | undefined = input.totalCalculado;
      if (recalculatedTotal === undefined && input.items && input.items.length > 0) {
        const isFeria = (input.modalidad ?? existing.modalidad) === 'FERIA';
        const sopasPrices: number[] = [];
        const segundosPrices: Array<{ almuerzo: number; suelto: number }> = [];
        for (const item of input.items) {
          const qty = item.cantidad ?? 1;
          if (item.sopaId) {
            const sopa = await queryRunner.manager.findOne(PlatoOrmEntity, {
              where: { id: item.sopaId },
            });
            const p = Number(
              isFeria
                ? (sopa?.precioSueltoFeria ?? sopa?.precioSuelto ?? 6)
                : (sopa?.precioSuelto ?? 6),
            );
            for (let i = 0; i < qty; i++) sopasPrices.push(p);
          }
          if (item.segundoId) {
            const seg = await queryRunner.manager.findOne(PlatoOrmEntity, {
              where: { id: item.segundoId },
            });
            const almuerzo = Number(
              isFeria
                ? (seg?.precioAlmuerzoFeria ?? seg?.precioAlmuerzo ?? 15)
                : (seg?.precioAlmuerzo ?? 15),
            );
            const suelto = Number(
              isFeria
                ? (seg?.precioSueltoFeria ?? seg?.precioSuelto ?? 12)
                : (seg?.precioSuelto ?? 12),
            );
            for (let i = 0; i < qty; i++) {
              segundosPrices.push({ almuerzo, suelto });
            }
          }
        }
        segundosPrices.sort((a, b) => {
          const diffA = a.almuerzo - a.suelto;
          const diffB = b.almuerzo - b.suelto;
          if (diffA !== diffB) return diffA - diffB;
          if (b.suelto !== a.suelto) return b.suelto - a.suelto;
          return b.almuerzo - a.almuerzo;
        });
        const almuerzos = Math.min(sopasPrices.length, segundosPrices.length);
        let computed = 0;
        for (let i = 0; i < segundosPrices.length; i++) {
          computed +=
            i < almuerzos ? segundosPrices[i].almuerzo : segundosPrices[i].suelto;
        }
        for (let i = almuerzos; i < sopasPrices.length; i++) {
          computed += sopasPrices[i];
        }
        recalculatedTotal = computed;
      }

      const patch: Partial<PedidoOrmEntity> = {};
      if (input.modalidad !== undefined) patch.modalidad = input.modalidad;
      if (input.ticketNumero !== undefined) patch.ticketNumero = input.ticketNumero;
      if (input.referencia !== undefined) patch.referencia = input.referencia;
      if (recalculatedTotal !== undefined) {
        patch.totalCalculado = recalculatedTotal;
      }
      if (input.totalFinal !== undefined) {
        patch.totalFinal = input.totalFinal;
      } else if (recalculatedTotal !== undefined && !existing.pagado) {
        patch.totalFinal = recalculatedTotal;
      }

      if (Object.keys(patch).length > 0) {
        await queryRunner.manager.update(PedidoOrmEntity, { id }, patch);
      }

      await queryRunner.commitTransaction();

      const full = await this.repo.findOneOrFail({
        where: { id },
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

  async cancelarPedido(id: string): Promise<Pedido> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const existing = await queryRunner.manager.findOne(PedidoOrmEntity, {
        where: { id },
        relations: ['items'],
      });
      if (!existing) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (existing.estado !== 'CANCELADO') {
        await this.adjustStock(queryRunner.manager, existing.items, 'RESTORE');
        await queryRunner.manager.update(
          PedidoOrmEntity,
          { id },
          { estado: 'CANCELADO' },
        );
      }

      await queryRunner.commitTransaction();

      const full = await this.repo.findOneOrFail({
        where: { id },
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

  async reactivarPedido(id: string): Promise<Pedido> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const existing = await queryRunner.manager.findOne(PedidoOrmEntity, {
        where: { id },
        relations: ['items'],
      });
      if (!existing) {
        throw new NotFoundException('Pedido no encontrado');
      }

      if (existing.estado === 'CANCELADO') {
        await this.adjustStock(queryRunner.manager, existing.items, 'DEDUCT');
        await queryRunner.manager.update(
          PedidoOrmEntity,
          { id },
          { estado: 'PENDIENTE' },
        );
      }

      await queryRunner.commitTransaction();

      const full = await this.repo.findOneOrFail({
        where: { id },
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

  async findCanceladosToday(): Promise<Pedido[]> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const rows = await this.repo.find({
      where: {
        creadoEn: Between(startOfDay, endOfDay),
        estado: 'CANCELADO',
      },
      relations: ['items', 'items.sopa', 'items.segundo'],
      order: { creadoEn: 'DESC' },
    });
    return rows.map((r) => this.toDomain(r));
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
      where: {
        creadoEn: Between(desde, hasta),
        estado: Not('CANCELADO'),
      },
      relations: ['items', 'items.sopa', 'items.segundo'],
      order: { creadoEn: 'DESC' },
    });
    return rows.map((r) => this.toDomain(r));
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
    await this.dataSource
      .getRepository(PedidoItemOrmEntity)
      .update({ pedidoId: id }, { servido: true });
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async deshacerDespacho(id: string): Promise<Pedido> {
    await this.repo.update(
      { id },
      {
        estado: 'PENDIENTE',
        sopasServidas: false,
        segundosServidos: false,
        sopasEntregadas: false,
        segundosEntregados: false,
      },
    );
    await this.dataSource
      .getRepository(PedidoItemOrmEntity)
      .update({ pedidoId: id }, { servido: false });
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async servirItem(
    pedidoId: string,
    itemId: string,
    servido = true,
  ): Promise<Pedido> {
    const itemRepo = this.dataSource.getRepository(PedidoItemOrmEntity);
    await itemRepo.update({ id: itemId, pedidoId }, { servido });

    const current = await this.repo.findOneOrFail({
      where: { id: pedidoId },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });

    const sopaItems = (current.items ?? []).filter((i) => Boolean(i.sopaId));
    const segundoItems = (current.items ?? []).filter((i) => Boolean(i.segundoId));
    const sopasServidas =
      sopaItems.length > 0 && sopaItems.every((i) => Boolean(i.servido));
    const segundosServidos =
      segundoItems.length > 0 && segundoItems.every((i) => Boolean(i.servido));

    await this.repo.update({ id: pedidoId }, { sopasServidas, segundosServidos });

    const updated = await this.repo.findOneOrFail({
      where: { id: pedidoId },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async entregarParcial(
    id: string,
    tipo: 'SOPA' | 'SEGUNDO',
  ): Promise<Pedido> {
    await this.repo.update(
      { id },
      tipo === 'SOPA'
        ? { sopasEntregadas: true }
        : { segundosEntregados: true },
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

    await this.repo.update(
      { id },
      {
        sopasServidas: nextSopas,
        segundosServidos: nextSegundos,
      },
    );

    const targetIds = (current.items ?? [])
      .filter((i) => (tipo === 'SOPA' ? Boolean(i.sopaId) : Boolean(i.segundoId)))
      .map((i) => i.id);
    if (targetIds.length > 0) {
      await this.dataSource
        .getRepository(PedidoItemOrmEntity)
        .update(targetIds, { servido: true });
    }

    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async recogerPlatos(id: string, usuario: string): Promise<Pedido> {
    await this.repo.update(
      { id },
      { platosRecogidos: true, recogidoPor: usuario.trim() || null },
    );
    const updated = await this.repo.findOneOrFail({
      where: { id },
      relations: ['items', 'items.sopa', 'items.segundo'],
    });
    return this.toDomain(updated);
  }

  async marcarPlatosRecogidos(id: string, usuario: string): Promise<Pedido> {
    return this.recogerPlatos(id, usuario);
  }

  async cobrar(id: string, input: CobrarPedidoInput): Promise<Pedido> {
    await this.repo.update(
      { id },
      {
        totalFinal: input.totalFinal,
        montoPagado: input.montoPagado,
        cambio: input.cambio,
        pagado: true,
        metodoPago: input.metodoPago ?? 'EFECTIVO',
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
        creadoEn: Between(startOfDay, new Date()),
      },
    });
  }
}
