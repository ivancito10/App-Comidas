import { Injectable, NotFoundException } from '@nestjs/common';
import { Plato } from '../../domain/entities/plato.entity';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../domain/ports/menu-notifier.port';
import { UpdatePlatoDto } from '../dtos/create-plato.dto';

@Injectable()
export class UpdatePlatoUseCase {
  constructor(
    private readonly menuRepo: MenuRepositoryPort,
    private readonly menuNotifier: MenuNotifierPort,
  ) {}

  async execute(id: string, dto: UpdatePlatoDto): Promise<Plato> {
    const existing = await this.menuRepo.findById(id);
    if (!existing) {
      throw new NotFoundException('Plato no encontrado');
    }

    const updated = await this.menuRepo.updatePlato(id, {
      ...(dto.nombre !== undefined ? { nombre: dto.nombre.trim() } : {}),
      ...(dto.tipo !== undefined ? { tipo: dto.tipo } : {}),
      ...(dto.activoHoy !== undefined ? { activoHoy: dto.activoHoy } : {}),
      ...(dto.agotado !== undefined ? { agotado: dto.agotado } : {}),
      ...(dto.precioAlmuerzo !== undefined
        ? { precioAlmuerzo: dto.precioAlmuerzo }
        : {}),
      ...(dto.precioSuelto !== undefined
        ? { precioSuelto: dto.precioSuelto }
        : {}),
      ...(dto.precioAlmuerzoFeria !== undefined
        ? { precioAlmuerzoFeria: dto.precioAlmuerzoFeria }
        : {}),
      ...(dto.precioSueltoFeria !== undefined
        ? { precioSueltoFeria: dto.precioSueltoFeria }
        : {}),
      ...(dto.presas !== undefined
        ? {
            presas: dto.presas.map((p) => ({
              nombre: p.nombre.trim(),
              cantidad: Math.max(0, Math.floor(p.cantidad)),
            })),
          }
        : {}),
      ...(dto.cantidadDisponible !== undefined
        ? {
            cantidadDisponible:
              dto.cantidadDisponible === null
                ? null
                : Math.max(0, Math.floor(dto.cantidadDisponible)),
            ...(dto.agotado === undefined &&
            (dto.cantidadDisponible === null || dto.cantidadDisponible > 0)
              ? { agotado: false }
              : {}),
          }
        : {}),
    });

    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return updated;
  }
}
