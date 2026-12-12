import { Plato, PresaStock, TipoPlato } from '../entities/plato.entity';

export interface UpdatePlatoInput {
  nombre?: string;
  tipo?: TipoPlato;
  activoHoy?: boolean;
  agotado?: boolean;
  precioAlmuerzo?: number;
  precioSuelto?: number;
  precioAlmuerzoFeria?: number | null;
  precioSueltoFeria?: number | null;
  presas?: PresaStock[];
  cantidadDisponible?: number | null;
}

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
    presas?: PresaStock[],
    cantidadDisponible?: number | null,
    precioAlmuerzoFeria?: number | null,
    precioSueltoFeria?: number | null,
  ): Promise<Plato>;
  abstract updatePlato(id: string, input: UpdatePlatoInput): Promise<Plato>;
  abstract updatePrecios(
    id: string,
    precioAlmuerzo?: number,
    precioSuelto?: number,
    precioAlmuerzoFeria?: number | null,
    precioSueltoFeria?: number | null,
  ): Promise<Plato>;
  abstract setAgotado(id: string, agotado: boolean): Promise<Plato>;
  abstract setActivoHoy(id: string, activoHoy: boolean): Promise<Plato>;
  abstract seedDefaultsIfEmpty(): Promise<void>;
  abstract seedTipicoMenu(): Promise<Plato[]>;
}
