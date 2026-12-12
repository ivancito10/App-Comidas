import { BadRequestException } from '@nestjs/common';
import { CreatePedidoUseCase } from './create-pedido.use-case';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';
import { NotifierPort } from '../../domain/ports/notifier.port';
import { Pedido } from '../../domain/entities/pedido.entity';

describe('CreatePedidoUseCase', () => {
  let useCase: CreatePedidoUseCase;
  let repo: jest.Mocked<PedidoRepositoryPort>;
  let notifier: jest.Mocked<NotifierPort>;

  beforeEach(() => {
    repo = {
      create: jest.fn(),
      findPendientes: jest.fn(),
      findToday: jest.fn(),
      findByDateRange: jest.fn(),
      findById: jest.fn(),
      markDespachado: jest.fn(),
      deshacerDespacho: jest.fn(),
      despacharParcial: jest.fn(),
      servirItem: jest.fn(),
      entregarParcial: jest.fn(),
      recogerPlatos: jest.fn(),
      marcarPlatosRecogidos: jest.fn(),
      updatePedido: jest.fn(),
      cancelarPedido: jest.fn(),
      reactivarPedido: jest.fn(),
      findCanceladosToday: jest.fn(),
      cobrar: jest.fn(),
      countToday: jest.fn().mockResolvedValue(4),
    };
    notifier = {
      notifyNuevoPedido: jest.fn(),
      notifyPedidoDespachado: jest.fn(),
      notifyPedidoActualizado: jest.fn(),
    };
    useCase = new CreatePedidoUseCase(repo, notifier);
  });

  it('creates an order with auto-correlative reference and notifies kitchen', async () => {
    const saved = new Pedido('p-1', 'FERIA', null, 'PENDIENTE', new Date(), [
      {
        sopaId: 'sopa-1',
        segundoId: 'seg-1',
        guarnicion: 'ARROZ',
        presa: null,
        notas: ['Sin llajwa'],
        cantidad: 1,
      },
    ], null, 0, 0, null, null, false, '#5');
    repo.create.mockResolvedValue(saved);

    const result = await useCase.execute({
      modalidad: 'FERIA',
      items: [
        {
          sopaId: 'sopa-1',
          segundoId: 'seg-1',
          guarnicion: 'ARROZ',
          notas: ['Sin llajwa'],
        },
      ],
    });

    expect(repo.create).toHaveBeenCalledWith({
      modalidad: 'FERIA',
      ticketNumero: '#5',
      referencia: null,
      vendedorNombre: null,
      usuarioId: null,
      totalCalculado: 0,
      totalFinal: 0,
      montoPagado: null,
      cambio: null,
      pagado: false,
      metodoPago: 'EFECTIVO',
      items: [
        {
          sopaId: 'sopa-1',
          segundoId: 'seg-1',
          guarnicion: 'ARROZ',
          presa: null,
          notas: ['Sin llajwa'],
          cantidad: 1,
          paraLlevar: false,
        },
      ],
    });
    expect(notifier.notifyNuevoPedido).toHaveBeenCalledWith(saved);
    expect(result.ticketNumero).toBe('#5');
  });

  it('throws BadRequestException if an item has neither sopa nor segundo', async () => {
    await expect(
      useCase.execute({
        modalidad: 'MESA',
        referencia: 'Mesa 2',
        items: [{ notas: ['Sin llajwa'] }],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
