import { Injectable, NotFoundException } from '@nestjs/common';
import { Pedido } from '../../domain/entities/pedido.entity';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';

@Injectable()
export class DespacharParcialUseCase {
  constructor(
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly notifier: NotifierPort,
  ) {}

  async execute(id: string, tipo: 'SOPA' | 'SEGUNDO'): Promise<Pedido> {
    const existing = await this.pedidoRepo.findById(id);
    if (!existing) {
      throw new NotFoundException('Pedido no encontrado');
    }

    const updated = await this.pedidoRepo.despacharParcial(id, tipo);

    if (updated.estado === 'DESPACHADO') {
      this.notifier.notifyPedidoDespachado(updated);
    } else {
      this.notifier.notifyPedidoActualizado(updated);
    }

    return updated;
  }
}
