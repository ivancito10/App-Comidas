import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { TipoReferencia } from '../../shared/database/entities/referencia.orm-entity';
import { CreateReferenciaDto } from './referencias.dto';
import { ReferenciasService } from './referencias.service';

@Controller('referencias')
export class ReferenciasController {
  constructor(private readonly service: ReferenciasService) {}

  @Get()
  findAll(
    @Query('tipo') tipo?: TipoReferencia,
    @Query('usuarioId') usuarioId?: string,
  ) {
    return this.service.findAll(tipo, usuarioId);
  }

  @Post()
  create(@Body() dto: CreateReferenciaDto) {
    return this.service.create(dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
