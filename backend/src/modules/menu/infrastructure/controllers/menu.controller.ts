import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { GetMenuHoyUseCase } from '../../application/use-cases/get-menu-hoy.use-case';
import { ToggleAgotadoUseCase } from '../../application/use-cases/toggle-agotado.use-case';
import { CreatePlatoUseCase } from '../../application/use-cases/create-plato.use-case';
import { UpdatePlatoUseCase } from '../../application/use-cases/update-plato.use-case';
import { ToggleAgotadoDto } from '../../application/dtos/toggle-agotado.dto';
import {
  CreatePlatoDto,
  ToggleActivoDto,
  UpdatePlatoDto,
  UpdatePreciosDto,
} from '../../application/dtos/create-plato.dto';
import { MenuRepositoryPort } from '../../domain/ports/menu.repository.port';
import { MenuNotifierPort } from '../../domain/ports/menu-notifier.port';

@Controller('menu')
export class MenuController {
  constructor(
    private readonly getMenuHoyUseCase: GetMenuHoyUseCase,
    private readonly toggleAgotadoUseCase: ToggleAgotadoUseCase,
    private readonly createPlatoUseCase: CreatePlatoUseCase,
    private readonly updatePlatoUseCase: UpdatePlatoUseCase,
    private readonly menuRepo: MenuRepositoryPort,
    private readonly menuNotifier: MenuNotifierPort,
  ) {}

  @Get('hoy')
  getMenuHoy() {
    return this.getMenuHoyUseCase.execute();
  }

  @Get('catalogo')
  getCatalogo() {
    return this.getMenuHoyUseCase.getCatalogo();
  }

  @Post('platos')
  createPlato(@Body() dto: CreatePlatoDto) {
    return this.createPlatoUseCase.execute(dto);
  }

  @Post('cargar-tipico')
  async cargarTipico() {
    const catalogo = await this.menuRepo.seedTipicoMenu();
    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return catalogo;
  }

  @Patch(':id')
  updatePlato(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlatoDto,
  ) {
    return this.updatePlatoUseCase.execute(id, dto);
  }

  @Patch(':id/precios')
  async updatePrecios(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePreciosDto,
  ) {
    const updated = await this.menuRepo.updatePrecios(
      id,
      dto.precioAlmuerzo,
      dto.precioSuelto,
      dto.precioAlmuerzoFeria,
      dto.precioSueltoFeria,
    );
    const menuHoy = await this.menuRepo.findMenuHoy();
    this.menuNotifier.notifyMenuActualizado(menuHoy);
    return updated;
  }

  @Patch(':id/agotado')
  toggleAgotado(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ToggleAgotadoDto,
  ) {
    return this.toggleAgotadoUseCase.execute(id, dto.agotado);
  }

  @Patch(':id/activo')
  toggleActivoHoy(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ToggleActivoDto,
  ) {
    return this.toggleAgotadoUseCase.toggleActivoHoy(id, dto.activoHoy);
  }
}
