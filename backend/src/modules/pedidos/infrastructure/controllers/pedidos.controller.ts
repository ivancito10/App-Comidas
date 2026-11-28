import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CobrarPedidoDto, CreatePedidoDto } from '../../application/dtos/create-pedido.dto';
import { DespacharParcialDto } from '../../application/dtos/update-estado.dto';
import { CreatePedidoUseCase } from '../../application/use-cases/create-pedido.use-case';
import { DespacharPedidoUseCase } from '../../application/use-cases/despachar-pedido.use-case';
import { DespacharParcialUseCase } from '../../application/use-cases/despachar-parcial.use-case';
import { GetColaCocinaUseCase } from '../../application/use-cases/get-cola-cocina.use-case';
import { PedidoRepositoryPort } from '../../domain/ports/pedido.repository.port';

@Controller('pedidos')
export class PedidosController {
  constructor(
    private readonly createPedidoUseCase: CreatePedidoUseCase,
    private readonly despacharPedidoUseCase: DespacharPedidoUseCase,
    private readonly despacharParcialUseCase: DespacharParcialUseCase,
    private readonly getColaCocinaUseCase: GetColaCocinaUseCase,
    private readonly pedidoRepo: PedidoRepositoryPort,
  ) {}

  @Post()
  create(@Body() dto: CreatePedidoDto) {
    return this.createPedidoUseCase.execute(dto);
  }

  @Get('cola')
  getColaCocina() {
    return this.getColaCocinaUseCase.execute();
  }

  @Get('hoy')
  getHoy(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    if (desde || hasta) {
      const start = desde ? new Date(`${desde}T00:00:00.000`) : new Date(0);
      const end = hasta ? new Date(`${hasta}T23:59:59.999`) : new Date();
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        return this.pedidoRepo.findByDateRange(start, end);
      }
    }
    return this.pedidoRepo.findToday();
  }

  @Patch(':id/despachar')
  despachar(@Param('id', ParseUUIDPipe) id: string) {
    return this.despacharPedidoUseCase.execute(id);
  }

  @Patch(':id/despachar-parcial')
  despacharParcial(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DespacharParcialDto,
  ) {
    return this.despacharParcialUseCase.execute(id, dto.tipo);
  }

  @Patch(':id/cobrar')
  cobrar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CobrarPedidoDto,
  ) {
    return this.pedidoRepo.cobrar(id, {
      totalFinal: dto.totalFinal,
      montoPagado: dto.montoPagado ?? null,
      cambio: dto.cambio ?? null,
    });
  }
}
