import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { OtpRequestDto } from './dto/otp-request.dto';
import { OtpVerifyDto } from './dto/otp-verify.dto';
import { StaffLoginDto } from './dto/staff-login.dto';

const OTP_TTL_MINUTES = 5;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async requestOtp(dto: OtpRequestDto) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.prisma.otp.create({
      data: { phone: dto.phone, code, expiresAt },
    });

    // NOTE: There is no real SMS gateway wired up yet. In production, swap
    // this block for eSMS.vn / SpeedSMS / Twilio Verify / Firebase Phone
    // Auth and DO NOT return `devCode` in the response to a real client -
    // it is only here so the frontend can be developed/tested end to end
    // without a paid SMS provider.
    this.logger.warn(`[DEV OTP] phone=${dto.phone} code=${code} (expires in ${OTP_TTL_MINUTES}m)`);

    return {
      ok: true,
      devCode: code,
      message:
        'OTP generated (dev mode - devCode is returned here only because no SMS provider is configured; remove before production).',
    };
  }

  async verifyOtp(dto: OtpVerifyDto) {
    const otp = await this.prisma.otp.findFirst({
      where: { phone: dto.phone, code: dto.code, consumed: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new BadRequestException('Invalid OTP code');
    }
    if (otp.expiresAt < new Date()) {
      throw new BadRequestException('OTP code has expired');
    }

    await this.prisma.otp.update({ where: { id: otp.id }, data: { consumed: true } });

    let customer = await this.prisma.customer.findUnique({ where: { phone: dto.phone } });
    if (!customer) {
      customer = await this.prisma.customer.create({ data: { phone: dto.phone } });
    }

    const payload: JwtPayload = { sub: customer.id, role: 'customer', phone: customer.phone };
    const token = await this.jwtService.signAsync(payload);

    return { token, customer };
  }

  async staffLogin(dto: StaffLoginDto) {
    const employee = await this.prisma.employee.findUnique({ where: { username: dto.username } });
    if (!employee) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const passwordOk = await bcrypt.compare(dto.password, employee.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const role = employee.role === 'ADMIN' ? 'admin' : 'staff';
    const payload: JwtPayload = {
      sub: employee.id,
      role,
      username: employee.username,
      employeeCode: employee.employeeCode,
    };
    const token = await this.jwtService.signAsync(payload);

    const { passwordHash: _hash, ...safeEmployee } = employee;
    return { token, employee: safeEmployee };
  }

  async me(user: JwtPayload) {
    if (user.role === 'customer') {
      const customer = await this.prisma.customer.findUnique({ where: { id: user.sub } });
      if (!customer) throw new NotFoundException('Customer not found');
      return { role: 'customer', profile: customer };
    }

    const employee = await this.prisma.employee.findUnique({ where: { id: user.sub } });
    if (!employee) throw new NotFoundException('Employee not found');
    const { passwordHash: _hash, ...safeEmployee } = employee;
    return { role: user.role, profile: safeEmployee };
  }
}
