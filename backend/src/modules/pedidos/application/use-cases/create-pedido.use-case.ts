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
        paraLlevar: Boolean(item.paraLlevar),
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

    let totalCalculado = dto.totalCalculado;
    if (totalCalculado === undefined && this.menuRepo) {
      const isFeria = dto.modalidad === 'FERIA';
      const sopasPrices: number[] = [];
      const segundosPrices: Array<{ almuerzo: number; suelto: number }> = [];
      for (const item of normalizedItems) {
        if (item.sopaId) {
          const sopa = await this.menuRepo.findById(item.sopaId);
          const p = Number(
            isFeria
              ? (sopa?.precioSueltoFeria ?? sopa?.precioSuelto ?? 6)
              : (sopa?.precioSuelto ?? 6),
          );
          for (let i = 0; i < item.cantidad; i++) sopasPrices.push(p);
        }
        if (item.segundoId) {
          const seg = await this.menuRepo.findById(item.segundoId);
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
          for (let i = 0; i < item.cantidad; i++) {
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
      totalCalculado = computed;
    }

    const pedido = await this.pedidoRepo.create({
      modalidad: dto.modalidad,
      ticketNumero,
      referencia,
      vendedorNombre: dto.vendedorNombre?.trim() || null,
      usuarioId: dto.usuarioId ?? null,
      totalCalculado: totalCalculado ?? 0,
      totalFinal: dto.totalFinal ?? totalCalculado ?? 0,
      montoPagado: dto.montoPagado ?? null,
      cambio: dto.cambio ?? null,
      pagado: dto.pagado ?? false,
      metodoPago: dto.metodoPago ?? 'EFECTIVO',
      items: normalizedItems,
    });

    this.notifier.notifyNuevoPedido(pedido);

    if (this.menuRepo && this.menuNotifier) {
      const menuHoy = await this.menuRepo.findMenuHoy();
      this.menuNotifier.notifyMenuActualizado(menuHoy);
    }

    return pedido;
  }
}
