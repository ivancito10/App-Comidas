import { Plato } from '../types/pedido.types';

export interface PricedLineInput {
  tipo: 'SOPA' | 'SEGUNDO';
  plato: Plato;
  cantidad: number;
}

export function calculateOrderTotal(lines: PricedLineInput[]): number {
  const sopasPrices: number[] = [];
  const segundos: Array<{ almuerzo: number; suelto: number }> = [];

  for (const line of lines) {
    for (let i = 0; i < line.cantidad; i++) {
      if (line.tipo === 'SOPA') {
        sopasPrices.push(Number(line.plato.precioSuelto ?? 6));
      } else {
        segundos.push({
          almuerzo: Number(line.plato.precioAlmuerzo ?? 15),
          suelto: Number(line.plato.precioSuelto ?? 12),
        });
      }
    }
  }

  // Pair sopas with segundos (prioritizing highest almuerzo savings)
  segundos.sort((a, b) => (b.almuerzo - b.suelto) - (a.almuerzo - a.suelto));

  const pairedCount = Math.min(sopasPrices.length, segundos.length);
  let total = 0;

  for (let i = 0; i < segundos.length; i++) {
    total += i < pairedCount ? segundos[i].almuerzo : segundos[i].suelto;
  }

  for (let i = pairedCount; i < sopasPrices.length; i++) {
    total += sopasPrices[i];
  }

  return total;
}
