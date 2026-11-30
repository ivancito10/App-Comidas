import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { RolUsuario } from '../../shared/database/entities/usuario.orm-entity';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  nombre: string;

  @IsOptional()
  @IsIn(['FERIA', 'MESERO', 'COCINERA'])
  rol?: RolUsuario;
}
