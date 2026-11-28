import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferenciaOrmEntity } from '../../shared/database/entities/referencia.orm-entity';
import { ReferenciasController } from './referencias.controller';
import { ReferenciasService } from './referencias.service';

@Module({
  imports: [TypeOrmModule.forFeature([ReferenciaOrmEntity])],
  controllers: [ReferenciasController],
  providers: [ReferenciasService],
  exports: [ReferenciasService],
})
export class ReferenciasModule {}
