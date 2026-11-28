import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatoOrmEntity } from './entities/plato.orm-entity';
import { PedidoOrmEntity } from './entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from './entities/pedido-item.orm-entity';
import { ReferenciaOrmEntity } from './entities/referencia.orm-entity';
import { UsuarioOrmEntity } from './entities/usuario.orm-entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USER', 'comida'),
        password: config.get<string>('DB_PASSWORD', 'comida123'),
        database: config.get<string>('DB_NAME', 'app_comida'),
        entities: [
          PlatoOrmEntity,
          PedidoOrmEntity,
          PedidoItemOrmEntity,
          ReferenciaOrmEntity,
          UsuarioOrmEntity,
        ],
        synchronize: config.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
      }),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
