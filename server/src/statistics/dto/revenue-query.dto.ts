import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export type RevenueGroupBy = 'day' | 'employee' | 'product' | 'category' | 'customer';

export class RevenueQueryDto {
  @ApiPropertyOptional({ enum: ['day', 'employee', 'product', 'category', 'customer'] })
  @IsOptional()
  @IsIn(['day', 'employee', 'product', 'category', 'customer'])
  groupBy?: RevenueGroupBy = 'day';

  @ApiPropertyOptional({ example: '2026-08-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-08-31' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({
    example: 'completed',
    description: 'Comma-separated order statuses to include, e.g. "completed,delivering". Defaults to "completed".',
  })
  @IsOptional()
  @IsString()
  statuses?: string;
}
