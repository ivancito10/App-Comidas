import { ModalidadPedido, Pedido, Plato } from '../types/pedido.types';

export interface PricedLineInput {
  tipo: 'SOPA' | 'SEGUNDO';
  plato: Plato;
  cantidad: number;
}

export interface BreakdownLine {
  tipo: 'ALMUERZO' | 'SEGUNDO_SUELTO' | 'SOPA_SUELTA';
  cantidad: number;
  descripcion: string;
  precioUnitario: number;
  subtotal: number;
}

export interface OrderBreakdown {
  total: number;
  almuerzos: number;
  sopasSueltas: number;
  segundosSueltos: number;
  items: BreakdownLine[];
}

export function calculateOrderBreakdown(
  lines: PricedLineInput[],
  modalidad: ModalidadPedido = 'MESA',
): OrderBreakdown {
  const isFeria = modalidad === 'FERIA';
  const sopas: Array<{ nombre: string; suelta: number }> = [];
  const segundos: Array<{ nombre: string; almuerzo: number; suelto: number }> = [];

  for (const line of lines) {
    for (let i = 0; i < line.cantidad; i++) {
      if (line.tipo === 'SOPA') {
        sopas.push({
          nombre: line.plato.nombre,
          suelta: Number(
            isFeria
              ? (line.plato.precioSueltoFeria ?? line.plato.precioSuelto ?? 6)
              : (line.plato.precioSuelto ?? 6),
          ),
        });
      } else {
        segundos.push({
          nombre: line.plato.nombre,
          almuerzo: Number(
            isFeria
              ? (line.plato.precioAlmuerzoFeria ?? line.plato.precioAlmuerzo ?? 15)
              : (line.plato.precioAlmuerzo ?? 15),
          ),
          suelto: Number(
            isFeria
              ? (line.plato.precioSueltoFeria ?? line.plato.precioSuelto ?? 12)
              : (line.plato.precioSuelto ?? 12),
          ),
        });
      }
    }
  }

  // Ordenar segundos:
  // 1. Menor diferencia (precioConSopa - precioSuelto) ascendente
  // 2. Mayor precioSuelto descendente
  // 3. Mayor precioConSopa descendente
  segundos.sort((a, b) => {
    const diffA = a.almuerzo - a.suelto;
    const diffB = b.almuerzo - b.suelto;
    if (diffA !== diffB) return diffA - diffB;
    if (b.suelto !== a.suelto) return b.suelto - a.suelto;
    return b.almuerzo - a.almuerzo;
  });

  const almuerzos = Math.min(sopas.length, segundos.length);
  const sopasSueltas = Math.max(0, sopas.length - segundos.length);
  const segundosSueltos = Math.max(0, segundos.length - sopas.length);

  const grouped = new Map<string, BreakdownLine>();
  const addLine = (
    tipo: BreakdownLine['tipo'],
    descripcion: string,
    precioUnitario: number,
  ) => {
    const key = `${tipo}|${descripcion}|${precioUnitario}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.cantidad += 1;
      existing.subtotal += precioUnitario;
    } else {
      grouped.set(key, {
        tipo,
        cantidad: 1,
        descripcion,
        precioUnitario,
        subtotal: precioUnitario,
      });
    }
  };

  let total = 0;

  for (let i = 0; i < segundos.length; i++) {
    const seg = segundos[i];
    if (i < almuerzos) {
      const sopa = sopas[i];
      total += seg.almuerzo;
      addLine('ALMUERZO', `Almuerzo (${seg.nombre} + ${sopa.nombre})`, seg.almuerzo);
    } else {
      total += seg.suelto;
      addLine('SEGUNDO_SUELTO', `Segundo suelto (${seg.nombre})`, seg.suelto);
    }
  }

  for (let i = almuerzos; i < sopas.length; i++) {
    const sopa = sopas[i];
    total += sopa.suelta;
    addLine('SOPA_SUELTA', `Sopa suelta (${sopa.nombre})`, sopa.suelta);
  }

  return {
    total,
    almuerzos,
    sopasSueltas,
    segundosSueltos,
    items: Array.from(grouped.values()),
  };
}

export function calculatePedidoBreakdown(
  pedido: Pedido,
  catalogo: Plato[],
): OrderBreakdown {
  const byId = new Map(catalogo.map((p) => [p.id, p]));
  const lines: PricedLineInput[] = [];

  for (const item of pedido.items) {
    if (item.sopaId || item.sopaNombre) {
      const found = item.sopaId ? byId.get(item.sopaId) : undefined;
      const fallbackPlato: Plato = found ?? {
        id: item.sopaId ?? 'sopa',
        nombre: item.sopaNombre ?? 'Sopa',
        tipo: 'SOPA',
        activoHoy: true,
        agotado: false,
        precioAlmuerzo: 0,
        precioSuelto: 6,
      };
      lines.push({ tipo: 'SOPA', plato: fallbackPlato, cantidad: item.cantidad });
    }

    if (item.segundoId || item.segundoNombre) {
      const found = item.segundoId ? byId.get(item.segundoId) : undefined;
      const nombreLower = (item.segundoNombre ?? '').toLowerCase();
      const defaultAlmuerzo = nombreLower.includes('chancho') || nombreLower.includes('cerdo')
        ? 17
        : nombreLower.includes('lomo')
          ? 16
          : 15;
      const defaultSuelto =
        nombreLower.includes('chancho') || nombreLower.includes('cerdo') ? 15 : 12;

      const fallbackPlato: Plato = found ?? {
        id: item.segundoId ?? 'segundo',
        nombre: item.segundoNombre ?? 'Segundo',
        tipo: 'SEGUNDO',
        activoHoy: true,
        agotado: false,
        precioAlmuerzo: defaultAlmuerzo,
        precioSuelto: defaultSuelto,
      };
      lines.push({ tipo: 'SEGUNDO', plato: fallbackPlato, cantidad: item.cantidad });
    }
  }

  return calculateOrderBreakdown(lines, pedido.modalidad);
}

export function calculateOrderTotal(
  lines: PricedLineInput[],
  modalidad: ModalidadPedido = 'MESA',
): number {
  return calculateOrderBreakdown(lines, modalidad).total;
}
