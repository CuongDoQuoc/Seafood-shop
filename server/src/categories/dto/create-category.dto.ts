import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Tom hum' })
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiPropertyOptional({ example: 'clxxxx-parent-id' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ example: 'https://loremflickr.com/640/480/shrimp?lock=1' })
  @IsOptional()
  @IsUrl()
  image?: string;
}
