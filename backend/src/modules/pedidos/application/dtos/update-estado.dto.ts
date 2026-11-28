import { IsIn } from 'class-validator';
import { EstadoPedido } from '../../domain/entities/pedido.entity';

export class UpdateEstadoDto {
  @IsIn(['PENDIENTE', 'DESPACHADO'])
  estado: EstadoPedido;
}
