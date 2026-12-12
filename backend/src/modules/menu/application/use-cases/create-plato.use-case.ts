import { Injectable } from '@nestjs/common';
import { Plato } from '../../domain/entities/plato.entity';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../domain/ports/menu-notifier.port';
import { CreatePlatoDto } from '../dtos/create-plato.dto';

@Injectable()
export class CreatePlatoUseCase {
  constructor(
    private readonly menuRepo: MenuRepositoryPort,
    private readonly menuNotifier: MenuNotifierPort,
  ) {}

  async execute(dto: CreatePlatoDto): Promise<Plato> {
    const defaultAlmuerzo = dto.tipo === 'SOPA' ? 0 : 15;
    const defaultSuelto = dto.tipo === 'SOPA' ? 6 : 12;

    const created = await this.menuRepo.createPlato(
      dto.nombre.trim(),
      dto.tipo,
      dto.activoHoy ?? true,
      dto.precioAlmuerzo ?? defaultAlmuerzo,
      dto.precioSuelto ?? defaultSuelto,
      dto.presas ?? [],
      dto.cantidadDisponible ?? null,
      dto.precioAlmuerzoFeria ?? null,
      dto.precioSueltoFeria ?? null,
    );
    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return created;
  }
}
