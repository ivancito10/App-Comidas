import { Injectable } from '@nestjs/common';
import { Pedido } from '../../domain/entities/pedido.entity';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';

@Injectable()
export class GetColaCocinaUseCase {
  constructor(private readonly pedidoRepo: PedidoRepositoryPort) {}

  async execute(): Promise<Pedido[]> {
    return this.pedidoRepo.findPendientes();
  }
}
