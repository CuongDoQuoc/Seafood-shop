import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender, EmployeeRole } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class CreateEmployeeDto {
  @ApiProperty({ example: 'NV003' })
  @IsString()
  employeeCode!: string;

  @ApiProperty({ example: 'Nguyen Van C' })
  @IsString()
  name!: string;

  @ApiProperty({ example: '0987654321' })
  @IsString()
  @Matches(/^0\d{9}$/, { message: 'phone must be a valid Vietnamese phone number' })
  phone!: string;

  @ApiPropertyOptional({ example: '123 Nguyen Trai, Q1, TP.HCM' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: '1998-05-20' })
  @IsOptional()
  @IsDateString()
  dob?: string;

  @ApiPropertyOptional({ enum: Gender, example: Gender.NAM })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiProperty({ example: 'staff3' })
  @IsString()
  username!: string;

  @ApiProperty({ example: 'nhanvien123' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({ enum: EmployeeRole, example: EmployeeRole.STAFF })
  @IsEnum(EmployeeRole)
  role!: EmployeeRole;
}
