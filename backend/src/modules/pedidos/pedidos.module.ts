import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PedidoOrmEntity } from '../../shared/database/entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from '../../shared/database/entities/pedido-item.orm-entity';
import { PedidoRepositoryPort } from './domain/ports/pedido.repository.port';
import { NotifierPort } from './domain/ports/notifier.port';
import { PostgresPedidoRepository } from './infrastructure/persistence/postgres-pedido.repository';
import { PedidosGateway } from './infrastructure/gateways/pedidos.gateway';
import { CreatePedidoUseCase } from './application/use-cases/create-pedido.use-case';
import { DespacharPedidoUseCase } from './application/use-cases/despachar-pedido.use-case';
import { DespacharParcialUseCase } from './application/use-cases/despachar-parcial.use-case';
import { GetColaCocinaUseCase } from './application/use-cases/get-cola-cocina.use-case';
import { PedidosController } from './infrastructure/controllers/pedidos.controller';
import { MenuNotifierPort } from '../menu/domain/ports/menu-notifier.port';
import { MenuModule } from '../menu/menu.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PedidoOrmEntity, PedidoItemOrmEntity]),
    forwardRef(() => MenuModule),
  ],
  controllers: [PedidosController],
  providers: [
    PedidosGateway,
    {
      provide: PedidoRepositoryPort,
      useClass: PostgresPedidoRepository,
    },
    {
      provide: NotifierPort,
      useExisting: PedidosGateway,
    },
    {
      provide: MenuNotifierPort,
      useExisting: PedidosGateway,
    },
    CreatePedidoUseCase,
    DespacharPedidoUseCase,
    DespacharParcialUseCase,
    GetColaCocinaUseCase,
  ],
  exports: [MenuNotifierPort, NotifierPort],
})
export class PedidosModule {}
