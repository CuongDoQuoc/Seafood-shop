import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Min } from 'class-validator';

export class ValidateDiscountCodeDto {
  @ApiProperty({ example: 'HAISAN10' })
  @IsString()
  code!: string;

  @ApiProperty({ example: 500000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  subtotal!: number;
}
