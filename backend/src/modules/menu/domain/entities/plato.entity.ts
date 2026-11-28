export type TipoPlato = 'SOPA' | 'SEGUNDO';

export class Plato {
  constructor(
    public readonly id: string,
    public readonly nombre: string,
    public readonly tipo: TipoPlato,
    public readonly activoHoy: boolean,
    public readonly agotado: boolean,
    public readonly precioAlmuerzo: number = 15,
    public readonly precioSuelto: number = 12,
  ) {}

  isDisponibleParaVenta(): boolean {
    return this.activoHoy && !this.agotado;
  }
}
