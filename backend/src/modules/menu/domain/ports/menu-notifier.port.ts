import { Plato } from '../entities/plato.entity';

export abstract class MenuNotifierPort {
  abstract notifyMenuActualizado(menuHoy: Plato[]): void;
}
