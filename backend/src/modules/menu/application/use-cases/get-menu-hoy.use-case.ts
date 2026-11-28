import { Injectable } from '@nestjs/common';
import { Plato } from '../../domain/entities/plato.entity';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';

@Injectable()
export class GetMenuHoyUseCase {
  constructor(private readonly menuRepo: MenuRepositoryPort) {}

  async execute(): Promise<Plato[]> {
    return this.menuRepo.findMenuHoy();
  }

  async getCatalogo(): Promise<Plato[]> {
    return this.menuRepo.findCatalogo();
  }
}
