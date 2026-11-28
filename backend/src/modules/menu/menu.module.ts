import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatoOrmEntity } from '../../shared/database/entities/plato.orm-entity';
import { MenuRepositoryPort } from './domain/ports/menu.repository.port';
import { PostgresMenuRepository } from './infrastructure/persistence/postgres-menu.repository';
import { GetMenuHoyUseCase } from './application/use-cases/get-menu-hoy.use-case';
import { ToggleAgotadoUseCase } from './application/use-cases/toggle-agotado.use-case';
import { CreatePlatoUseCase } from './application/use-cases/create-plato.use-case';
import { UpdatePlatoUseCase } from './application/use-cases/update-plato.use-case';
import { MenuController } from './infrastructure/controllers/menu.controller';
import { PedidosModule } from '../pedidos/pedidos.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PlatoOrmEntity]),
    forwardRef(() => PedidosModule),
  ],
  controllers: [MenuController],
  providers: [
    {
      provide: MenuRepositoryPort,
      useClass: PostgresMenuRepository,
    },
    GetMenuHoyUseCase,
    ToggleAgotadoUseCase,
    CreatePlatoUseCase,
    UpdatePlatoUseCase,
  ],
  exports: [MenuRepositoryPort],
})
export class MenuModule {}
