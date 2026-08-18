import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { computeDiscountAmount } from './discount.utils';
import { CreateDiscountCodeDto } from './dto/create-discount-code.dto';
import { UpdateDiscountCodeDto } from './dto/update-discount-code.dto';
import { ValidateDiscountCodeDto } from './dto/validate-discount-code.dto';

@Injectable()
export class DiscountCodesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.discountCode.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const code = await this.prisma.discountCode.findUnique({ where: { id } });
    if (!code) throw new NotFoundException('Discount code not found');
    return code;
  }

  async validate(dto: ValidateDiscountCodeDto) {
    const discountCode = await this.prisma.discountCode.findUnique({
      where: { code: dto.code.trim().toUpperCase() },
    });
    if (!discountCode) {
      throw new BadRequestException('Discount code does not exist');
    }

    const discountAmount = computeDiscountAmount(discountCode, dto.subtotal);

    return {
      discountCodeId: discountCode.id,
      code: discountCode.code,
      discountAmount,
    };
  }

  async create(dto: CreateDiscountCodeDto) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.discountCode.findUnique({ where: { code } });
    if (existing) {
      throw new BadRequestException('A discount code with this code already exists');
    }

    return this.prisma.discountCode.create({
      data: {
        code,
        type: dto.type,
        value: dto.value,
        maxUses: dto.maxUses,
        active: dto.active ?? true,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async update(id: string, dto: UpdateDiscountCodeDto) {
    await this.findOne(id);

    const data: Record<string, unknown> = {};
    if (dto.code) data.code = dto.code.trim().toUpperCase();
    if (dto.type) data.type = dto.type;
    if (dto.value !== undefined) data.value = dto.value;
    if (dto.maxUses !== undefined) data.maxUses = dto.maxUses;
    if (dto.active !== undefined) data.active = dto.active;
    if (dto.expiresAt !== undefined) data.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;

    return this.prisma.discountCode.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.discountCode.delete({ where: { id } });
    return { deleted: true };
  }
}
