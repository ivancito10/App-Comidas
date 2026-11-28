import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Pedido } from '../../domain/entities/pedido.entity';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';

@Injectable()
export class DespacharPedidoUseCase {
  constructor(
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly notifier: NotifierPort,
  ) {}

  async execute(id: string): Promise<Pedido> {
    const existing = await this.pedidoRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`Pedido ${id} no encontrado`);
    }
    if (!existing.puedeDespacharse()) {
      throw new BadRequestException(`El pedido ${id} ya fue despachado`);
    }

    const updated = await this.pedidoRepo.markDespachado(id);
    this.notifier.notifyPedidoDespachado(updated);
    return updated;
  }
}
