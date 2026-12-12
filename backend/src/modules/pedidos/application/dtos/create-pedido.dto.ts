import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  Guarnicion,
  MetodoPago,
  ModalidadPedido,
} from '../../domain/entities/pedido.entity';

export class CreatePedidoItemDto {
  @IsOptional()
  @IsUUID()
  sopaId?: string | null;

  @IsOptional()
  @IsUUID()
  segundoId?: string | null;

  @IsOptional()
  @IsIn(['ARROZ', 'FIDEO', 'MIXTO'])
  guarnicion?: Guarnicion | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  presa?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  notas?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  cantidad?: number;

  @IsOptional()
  @IsBoolean()
  paraLlevar?: boolean;
}

export class CreatePedidoDto {
  @IsIn(['MESA', 'LLEVAR', 'FERIA'])
  modalidad: ModalidadPedido;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  ticketNumero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referencia?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  vendedorNombre?: string | null;

  @IsOptional()
  @IsUUID()
  usuarioId?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalCalculado?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalFinal?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  montoPagado?: number | null;

  @IsOptional()
  @IsNumber()
  cambio?: number | null;

  @IsOptional()
  @IsBoolean()
  pagado?: boolean;

  @IsOptional()
  @IsIn(['EFECTIVO', 'QR'])
  metodoPago?: MetodoPago;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePedidoItemDto)
  items: CreatePedidoItemDto[];
}

export class CobrarPedidoDto {
  @IsNumber()
  @Min(0)
  totalFinal: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  montoPagado?: number | null;

  @IsOptional()
  @IsNumber()
  cambio?: number | null;

  @IsOptional()
  @IsIn(['EFECTIVO', 'QR'])
  metodoPago?: MetodoPago;
}

export class RecogerPlatosDto {
  @IsString()
  @MaxLength(60)
  usuario: string;
}

export class UpdatePedidoDto {
  @IsOptional()
  @IsIn(['MESA', 'LLEVAR', 'FERIA'])
  modalidad?: ModalidadPedido;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  ticketNumero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referencia?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalCalculado?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalFinal?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePedidoItemDto)
  items?: CreatePedidoItemDto[];
}
