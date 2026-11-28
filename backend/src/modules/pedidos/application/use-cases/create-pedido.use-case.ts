import { BadRequestException, Injectable } from '@nestjs/common';
import { Pedido } from '../../domain/entities/pedido.entity';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';
import { CreatePedidoDto } from '../dtos/create-pedido.dto';

@Injectable()
export class CreatePedidoUseCase {
  constructor(
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly notifier: NotifierPort,
  ) {}

  async execute(dto: CreatePedidoDto): Promise<Pedido> {
    const normalizedItems = dto.items.map((item) => {
      if (!item.sopaId && !item.segundoId) {
        throw new BadRequestException(
          'Cada ítem debe incluir al menos una sopa o un segundo',
        );
      }
      return {
        sopaId: item.sopaId ?? null,
        segundoId: item.segundoId ?? null,
        guarnicion: item.segundoId ? (item.guarnicion ?? null) : null,
        notas: item.notas ?? [],
        cantidad: item.cantidad ?? 1,
      };
    });

    const todayCount = await this.pedidoRepo.countToday();
    const ticketNum = todayCount + 1;
    const rawRef = dto.referencia?.trim() || null;

    const referencia = rawRef
      ? rawRef.includes('#')
        ? rawRef
        : `${rawRef} • Ticket #${ticketNum}`
      : `Ticket #${ticketNum}`;

    const pedido = await this.pedidoRepo.create({
      modalidad: dto.modalidad,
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
    return pedido;
  }
}
