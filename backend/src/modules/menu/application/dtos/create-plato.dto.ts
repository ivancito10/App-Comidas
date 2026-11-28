import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoPlato } from '../../domain/entities/plato.entity';

export class CreatePlatoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @IsIn(['SOPA', 'SEGUNDO'])
  tipo: TipoPlato;

  @IsOptional()
  @IsBoolean()
  activoHoy?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzo?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSuelto?: number;
}

export class ToggleActivoDto {
  @IsBoolean()
  activoHoy: boolean;
}

export class UpdatePreciosDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzo?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSuelto?: number;
}
