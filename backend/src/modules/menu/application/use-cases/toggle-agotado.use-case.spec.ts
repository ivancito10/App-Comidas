import { NotFoundException } from '@nestjs/common';
import { ToggleAgotadoUseCase } from './toggle-agotado.use-case';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../domain/ports/menu-notifier.port';
import { Plato } from '../../domain/entities/plato.entity';

describe('ToggleAgotadoUseCase', () => {
  let useCase: ToggleAgotadoUseCase;
  let repo: jest.Mocked<MenuRepositoryPort>;
  let notifier: jest.Mocked<MenuNotifierPort>;

  beforeEach(() => {
    repo = {
      findMenuHoy: jest.fn(),
      findCatalogo: jest.fn(),
      findById: jest.fn(),
      createPlato: jest.fn(),
      updatePlato: jest.fn(),
      updatePrecios: jest.fn(),
      setAgotado: jest.fn(),
      setActivoHoy: jest.fn(),
      seedDefaultsIfEmpty: jest.fn(),
      seedTipicoMenu: jest.fn(),
    };
    notifier = {
      notifyMenuActualizado: jest.fn(),
    };
    useCase = new ToggleAgotadoUseCase(repo, notifier);
  });

  it('marks dish as agotado and broadcasts updated menu', async () => {
    const plato = new Plato('1', 'Sopa de Maní', 'SOPA', true, false);
    const updated = new Plato('1', 'Sopa de Maní', 'SOPA', true, true);
    repo.findById.mockResolvedValue(plato);
    repo.setAgotado.mockResolvedValue(updated);
    repo.findMenuHoy.mockResolvedValue([updated]);

    const result = await useCase.execute('1', true);

    expect(result.agotado).toBe(true);
    expect(notifier.notifyMenuActualizado).toHaveBeenCalledWith([updated]);
  });

  it('throws NotFoundException when plato does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(useCase.execute('missing', true)).rejects.toThrow(NotFoundException);
  });
});
