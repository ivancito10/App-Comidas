import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Optional,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CobrarPedidoDto,
  CreatePedidoDto,
  RecogerPlatosDto,
  UpdatePedidoDto,
} from '../../application/dtos/create-pedido.dto';
import { DespacharParcialDto } from '../../application/dtos/update-estado.dto';
import { CreatePedidoUseCase } from '../../application/use-cases/create-pedido.use-case';
import { DespacharPedidoUseCase } from '../../application/use-cases/despachar-pedido.use-case';
import { DespacharParcialUseCase } from '../../application/use-cases/despachar-parcial.use-case';
import { GetColaCocinaUseCase } from '../../application/use-cases/get-cola-cocina.use-case';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';
import { MenuRepositoryPort } from '../../../menu/domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../../menu/domain/ports/menu-notifier.port';

@Controller('pedidos')
export class PedidosController {
  constructor(
    private readonly createPedidoUseCase: CreatePedidoUseCase,
    private readonly despacharPedidoUseCase: DespacharPedidoUseCase,
    private readonly despacharParcialUseCase: DespacharParcialUseCase,
    private readonly getColaCocinaUseCase: GetColaCocinaUseCase,
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly notifier: NotifierPort,
    @Optional() private readonly menuRepo?: MenuRepositoryPort,
    @Optional() private readonly menuNotifier?: MenuNotifierPort,
  ) {}

  @Post()
  create(@Body() dto: CreatePedidoDto) {
    return this.createPedidoUseCase.execute(dto);
  }

  @Get('cola')
  getColaCocina() {
    return this.getColaCocinaUseCase.execute();
  }

  @Get('cancelados')
  getCanceladosHoy() {
    return this.pedidoRepo.findCanceladosToday();
  }

  @Get('hoy')
  getHoy(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    if (desde || hasta) {
      const start = desde ? new Date(`${desde}T00:00:00.000`) : new Date(0);
      const end = hasta ? new Date(`${hasta}T23:59:59.999`) : new Date();
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        return this.pedidoRepo.findByDateRange(start, end);
      }
    }
    return this.pedidoRepo.findToday();
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePedidoDto,
  ) {
    const normalizedItems = dto.items?.map((item) => {
      if (!item.sopaId && !item.segundoId) {
        throw new BadRequestException(
          'Cada ítem debe incluir al menos una sopa o un segundo',
        );
      }
      return {
        sopaId: item.sopaId ?? null,
        segundoId: item.segundoId ?? null,
        guarnicion: item.segundoId ? (item.guarnicion ?? null) : null,
        presa: item.segundoId && item.presa ? item.presa.trim() : null,
        notas: item.notas ?? [],
        cantidad: item.cantidad ?? 1,
        paraLlevar: Boolean(item.paraLlevar),
      };
    });

    const updated = await this.pedidoRepo.updatePedido(id, {
      ...(dto.modalidad !== undefined ? { modalidad: dto.modalidad } : {}),
      ...(dto.ticketNumero !== undefined
        ? {
            ticketNumero: dto.ticketNumero?.trim()
              ? dto.ticketNumero.trim().startsWith('#')
                ? dto.ticketNumero.trim()
                : `#${dto.ticketNumero.trim()}`
              : null,
          }
        : {}),
      ...(dto.referencia !== undefined
        ? { referencia: dto.referencia?.trim() || null }
        : {}),
      ...(dto.totalCalculado !== undefined
        ? { totalCalculado: dto.totalCalculado }
        : {}),
      ...(dto.totalFinal !== undefined ? { totalFinal: dto.totalFinal } : {}),
      ...(normalizedItems ? { items: normalizedItems } : {}),
    });

    this.notifier.notifyPedidoActualizado(updated);
    if (this.menuRepo && this.menuNotifier) {
      this.menuNotifier.notifyMenuActualizado(await this.menuRepo.findMenuHoy());
    }
    return updated;
  }

  @Patch(':id/cancelar')
  async cancelar(@Param('id', ParseUUIDPipe) id: string) {
    const cancelled = await this.pedidoRepo.cancelarPedido(id);
    this.notifier.notifyPedidoDespachado(cancelled);
    this.notifier.notifyPedidoActualizado(cancelled);
    if (this.menuRepo && this.menuNotifier) {
      this.menuNotifier.notifyMenuActualizado(await this.menuRepo.findMenuHoy());
    }
    return cancelled;
  }

  @Patch(':id/reactivar')
  async reactivar(@Param('id', ParseUUIDPipe) id: string) {
    const reactivated = await this.pedidoRepo.reactivarPedido(id);
    this.notifier.notifyPedidoActualizado(reactivated);
    if (this.menuRepo && this.menuNotifier) {
      this.menuNotifier.notifyMenuActualizado(await this.menuRepo.findMenuHoy());
    }
    return reactivated;
  }

  @Patch(':id/despachar')
  despachar(@Param('id', ParseUUIDPipe) id: string) {
    return this.despacharPedidoUseCase.execute(id);
  }

  @Patch(':id/deshacer-despacho')
  async deshacerDespacho(@Param('id', ParseUUIDPipe) id: string) {
    const updated = await this.pedidoRepo.deshacerDespacho(id);
    this.notifier.notifyPedidoActualizado(updated);
    return updated;
  }

  @Patch(':id/despachar-parcial')
  despacharParcial(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DespacharParcialDto,
  ) {
    return this.despacharParcialUseCase.execute(id, dto.tipo);
  }

  @Patch(':id/items/:itemId/servido')
  async servirItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() body?: { servido?: boolean },
  ) {
    const updated = await this.pedidoRepo.servirItem(
      id,
      itemId,
      body?.servido ?? true,
    );
    this.notifier.notifyPedidoActualizado(updated);
    return updated;
  }

  @Patch(':id/entregar-parcial')
  async entregarParcial(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DespacharParcialDto,
  ) {
    const updated = await this.pedidoRepo.entregarParcial(id, dto.tipo);
    this.notifier.notifyPedidoActualizado(updated);
    return updated;
  }

  @Patch(':id/recoger-platos')
  async recogerPlatos(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecogerPlatosDto,
  ) {
    const updated = await this.pedidoRepo.recogerPlatos(id, dto.usuario);
    this.notifier.notifyPedidoActualizado(updated);
    return updated;
  }

  @Patch(':id/cobrar')
  async cobrar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CobrarPedidoDto,
  ) {
    const updated = await this.pedidoRepo.cobrar(id, {
      totalFinal: dto.totalFinal,
      montoPagado: dto.montoPagado ?? null,
      cambio: dto.cambio ?? null,
      metodoPago: dto.metodoPago ?? 'EFECTIVO',
    });
    this.notifier.notifyPedidoActualizado(updated);
    return updated;
  }
}
