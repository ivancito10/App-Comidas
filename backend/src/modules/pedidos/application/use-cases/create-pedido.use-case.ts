import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { Pedido } from '../../domain/entities/pedido.entity';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';
import { CreatePedidoDto } from '../dtos/create-pedido.dto';
import { MenuRepositoryPort } from '../../../menu/domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../../menu/domain/ports/menu-notifier.port';

@Injectable()
export class CreatePedidoUseCase {
  constructor(
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly notifier: NotifierPort,
    @Optional() private readonly menuRepo?: MenuRepositoryPort,
    @Optional() private readonly menuNotifier?: MenuNotifierPort,
  ) {}

  async execute(dto: CreatePedidoDto): Promise<Pedido> {
    let hasPresas = false;
    const normalizedItems = dto.items.map((item) => {
      if (!item.sopaId && !item.segundoId) {
        throw new BadRequestException(
          'Cada ítem debe incluir al menos una sopa o un segundo',
        );
      }
      const presa = item.segundoId && item.presa ? item.presa.trim() : null;
      if (presa) hasPresas = true;
      return {
        sopaId: item.sopaId ?? null,
        segundoId: item.segundoId ?? null,
        guarnicion: item.segundoId ? (item.guarnicion ?? null) : null,
        presa,
        notas: item.notas ?? [],
        cantidad: item.cantidad ?? 1,
      };
    });

    const todayCount = await this.pedidoRepo.countToday();
    const rawTicket = dto.ticketNumero?.trim();
    const ticketNumero = rawTicket
      ? rawTicket.startsWith('#')
        ? rawTicket
        : `#${rawTicket}`
      : `#${todayCount + 1}`;
    const referencia = dto.referencia?.trim() || null;

    const pedido = await this.pedidoRepo.create({
      modalidad: dto.modalidad,
      ticketNumero,
      referencia,
      vendedorNombre: dto.vendedorNombre?.trim() || null,
      totalCalculado: dto.totalCalculado ?? 0,
      totalFinal: dto.totalFinal ?? dto.totalCalculado ?? 0,
      montoPagado: dto.montoPagado ?? null,
      cambio: dto.cambio ?? null,
      pagado: dto.pagado ?? false,
      items: normalizedItems,
    });

    this.notifier.notifyNuevoPedido(pedido);

    if (hasPresas && this.menuRepo && this.menuNotifier) {
      const menuHoy = await this.menuRepo.findMenuHoy();
      this.menuNotifier.notifyMenuActualizado(menuHoy);
    }

    return pedido;
  }
}
