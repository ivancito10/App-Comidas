export type TipoPlato = 'SOPA' | 'SEGUNDO';

export interface PresaStock {
  nombre: string;
  cantidad: number;
}

export class Plato {
  constructor(
    public readonly id: string,
    public readonly nombre: string,
    public readonly tipo: TipoPlato,
    public readonly activoHoy: boolean,
    public readonly agotado: boolean,
    public readonly precioAlmuerzo: number = 15,
    public readonly precioSuelto: number = 12,
    public readonly presas: PresaStock[] = [],
    public readonly cantidadDisponible: number | null = null,
    public readonly precioAlmuerzoFeria: number | null = null,
    public readonly precioSueltoFeria: number | null = null,
  ) {}

  isDisponibleParaVenta(): boolean {
    if (!this.activoHoy || this.agotado) return false;
    if (this.cantidadDisponible !== null && this.cantidadDisponible <= 0) {
      return false;
    }
    return true;
  }
}
