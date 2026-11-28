import { IsIn } from 'class-validator';
import { EstadoPedido } from '../../domain/entities/pedido.entity';

export class UpdateEstadoDto {
  @IsIn(['PENDIENTE', 'DESPACHADO'])
  estado: EstadoPedido;
}

export class DespacharParcialDto {
  @IsIn(['SOPA', 'SEGUNDO'])
  tipo: 'SOPA' | 'SEGUNDO';
}
