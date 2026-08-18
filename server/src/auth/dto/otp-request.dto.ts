import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class OtpRequestDto {
  @ApiProperty({ example: '0912345678' })
  @IsString()
  @Matches(/^0\d{9}$/, { message: 'phone must be a valid Vietnamese phone number (10 digits, starting with 0)' })
  phone!: string;
}
