import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatoOrmEntity } from './entities/plato.orm-entity';
import { PedidoOrmEntity } from './entities/pedido.orm-entity';
import { PedidoItemOrmEntity } from './entities/pedido-item.orm-entity';
import { ReferenciaOrmEntity } from './entities/referencia.orm-entity';
import { UsuarioOrmEntity } from './entities/usuario.orm-entity';

const ENTITIES = [
  PlatoOrmEntity,
  PedidoOrmEntity,
  PedidoItemOrmEntity,
  ReferenciaOrmEntity,
  UsuarioOrmEntity,
];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const isProduction = config.get<string>('NODE_ENV') === 'production';
        const synchronize =
          config.get<string>('DB_SYNCHRONIZE', 'true') === 'true';
        const sslConfig =
          isProduction || Boolean(databaseUrl)
            ? { rejectUnauthorized: false }
            : false;

        if (databaseUrl) {
          return {
            type: 'postgres',
            url: databaseUrl,
            entities: ENTITIES,
            synchronize,
            ssl: sslConfig,
          };
        }

        return {
          type: 'postgres',
          host: config.get<string>('DB_HOST', 'localhost'),
          port: config.get<number>('DB_PORT', 5432),
          username: config.get<string>('DB_USER', 'comida'),
          password: config.get<string>('DB_PASSWORD', 'comida123'),
          database: config.get<string>('DB_NAME', 'app_comida'),
          entities: ENTITIES,
          synchronize,
          ssl: sslConfig,
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
