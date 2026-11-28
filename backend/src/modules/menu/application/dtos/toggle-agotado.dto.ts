import { IsBoolean } from 'class-validator';

export class ToggleAgotadoDto {
  @IsBoolean()
  agotado: boolean;
}
