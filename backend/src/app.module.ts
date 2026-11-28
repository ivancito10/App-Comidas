import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './shared/database/database.module';
import { PedidosModule } from './modules/pedidos/pedidos.module';
import { MenuModule } from './modules/menu/menu.module';
import { ReferenciasModule } from './modules/referencias/referencias.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    PedidosModule,
    MenuModule,
    ReferenciasModule,
    UsuariosModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
