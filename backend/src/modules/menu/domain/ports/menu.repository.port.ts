import { Plato, TipoPlato } from '../entities/plato.entity';

export abstract class MenuRepositoryPort {
  abstract findMenuHoy(): Promise<Plato[]>;
  abstract findCatalogo(): Promise<Plato[]>;
  abstract findById(id: string): Promise<Plato | null>;
  abstract createPlato(
    nombre: string,
    tipo: TipoPlato,
    activoHoy?: boolean,
    precioAlmuerzo?: number,
    precioSuelto?: number,
  ): Promise<Plato>;
  abstract updatePrecios(
    id: string,
    precioAlmuerzo?: number,
    precioSuelto?: number,
  ): Promise<Plato>;
  abstract setAgotado(id: string, agotado: boolean): Promise<Plato>;
  abstract setActivoHoy(id: string, activoHoy: boolean): Promise<Plato>;
  abstract seedDefaultsIfEmpty(): Promise<void>;
  abstract seedTipicoMenu(): Promise<Plato[]>;
}
