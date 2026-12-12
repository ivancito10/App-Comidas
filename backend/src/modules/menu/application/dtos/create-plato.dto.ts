import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { TipoPlato } from '../../domain/entities/plato.entity';

export class PresaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  nombre: string;

  @IsInt()
  @Min(0)
  cantidad: number;
}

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

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzoFeria?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSueltoFeria?: number | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PresaDto)
  presas?: PresaDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  cantidadDisponible?: number | null;
}

export class UpdatePlatoDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsIn(['SOPA', 'SEGUNDO'])
  tipo?: TipoPlato;

  @IsOptional()
  @IsBoolean()
  activoHoy?: boolean;

  @IsOptional()
  @IsBoolean()
  agotado?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzo?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSuelto?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzoFeria?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSueltoFeria?: number | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PresaDto)
  presas?: PresaDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  cantidadDisponible?: number | null;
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

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioAlmuerzoFeria?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precioSueltoFeria?: number | null;
}
