import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

const SALT_ROUNDS = 10;

function omitPasswordHash<T extends { passwordHash?: string }>(employee: T) {
  const { passwordHash: _hash, ...rest } = employee;
  return rest;
}

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const employees = await this.prisma.employee.findMany({ orderBy: { createdAt: 'desc' } });
    return employees.map(omitPasswordHash);
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });
    if (!employee) throw new NotFoundException('Employee not found');
    return omitPasswordHash(employee);
  }

  async create(dto: CreateEmployeeDto) {
    const [byCode, byPhone, byUsername] = await Promise.all([
      this.prisma.employee.findUnique({ where: { employeeCode: dto.employeeCode } }),
      this.prisma.employee.findUnique({ where: { phone: dto.phone } }),
      this.prisma.employee.findUnique({ where: { username: dto.username } }),
    ]);
    if (byCode) throw new BadRequestException('Employee code already in use');
    if (byPhone) throw new BadRequestException('Phone number already in use');
    if (byUsername) throw new BadRequestException('Username already in use');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const employee = await this.prisma.employee.create({
      data: {
        employeeCode: dto.employeeCode,
        name: dto.name,
        phone: dto.phone,
        address: dto.address,
        dob: dto.dob ? new Date(dto.dob) : undefined,
        gender: dto.gender,
        username: dto.username,
        passwordHash,
        role: dto.role,
      },
    });

    return omitPasswordHash(employee);
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    const existing = await this.prisma.employee.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Employee not found');

    const data: Record<string, unknown> = {};
    if (dto.employeeCode !== undefined) data.employeeCode = dto.employeeCode;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.dob !== undefined) data.dob = dto.dob ? new Date(dto.dob) : null;
    if (dto.gender !== undefined) data.gender = dto.gender;
    if (dto.username !== undefined) data.username = dto.username;
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    }

    const employee = await this.prisma.employee.update({ where: { id }, data });
    return omitPasswordHash(employee);
  }

  async remove(id: string) {
    const existing = await this.prisma.employee.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Employee not found');
    await this.prisma.employee.delete({ where: { id } });
    return { deleted: true };
  }
}
