import { Injectable, NotFoundException } from '@nestjs/common';
import { Plato } from '../../domain/entities/plato.entity';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../domain/ports/menu-notifier.port';

@Injectable()
export class ToggleAgotadoUseCase {
  constructor(
    private readonly menuRepo: MenuRepositoryPort,
    private readonly menuNotifier: MenuNotifierPort,
  ) {}

  async execute(id: string, agotado: boolean): Promise<Plato> {
    const existing = await this.menuRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`Plato ${id} no encontrado`);
    }

    const updated = await this.menuRepo.setAgotado(id, agotado);
    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return updated;
  }

  async toggleActivoHoy(id: string, activoHoy: boolean): Promise<Plato> {
    const existing = await this.menuRepo.findById(id);
    if (!existing) {
      throw new NotFoundException(`Plato ${id} no encontrado`);
    }

    const updated = await this.menuRepo.setActivoHoy(id, activoHoy);
    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return updated;
  }
}
