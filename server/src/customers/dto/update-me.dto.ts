import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Nguyen Van Khach' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: '45 Le Loi, Q1, TP.HCM' })
  @IsOptional()
  @IsString()
  address?: string;
}
