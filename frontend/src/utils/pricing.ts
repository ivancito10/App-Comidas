import { Plato } from '../types/pedido.types';

export interface PricedLineInput {
  tipo: 'SOPA' | 'SEGUNDO';
  plato: Plato;
  cantidad: number;
}

export interface OrderBreakdown {
  total: number;
  almuerzos: number;
  sopasSueltas: number;
  segundosSueltos: number;
}

export function calculateOrderBreakdown(lines: PricedLineInput[]): OrderBreakdown {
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

  segundos.sort((a, b) => (b.almuerzo - b.suelto) - (a.almuerzo - a.suelto));

  const almuerzos = Math.min(sopasPrices.length, segundos.length);
  const sopasSueltas = Math.max(0, sopasPrices.length - segundos.length);
  const segundosSueltos = Math.max(0, segundos.length - sopasPrices.length);

  let total = 0;

  for (let i = 0; i < segundos.length; i++) {
    total += i < almuerzos ? segundos[i].almuerzo : segundos[i].suelto;
  }

  for (let i = almuerzos; i < sopasPrices.length; i++) {
    total += sopasPrices[i];
  }

  return {
    total,
    almuerzos,
    sopasSueltas,
    segundosSueltos,
  };
}

export function calculateOrderTotal(lines: PricedLineInput[]): number {
  return calculateOrderBreakdown(lines).total;
}
