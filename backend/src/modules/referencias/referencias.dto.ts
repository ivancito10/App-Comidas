import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { TipoReferencia } from '../../shared/database/entities/referencia.orm-entity';

export class CreateReferenciaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nombre: string;

  @IsIn(['MESA', 'CASERA'])
  tipo: TipoReferencia;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  usuarioId?: string | null;
}
