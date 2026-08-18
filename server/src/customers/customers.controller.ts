import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CurrentUserData } from '../common/interfaces/jwt-payload.interface';
import { CustomersService } from './customers.service';
import { UpdateMeDto } from './dto/update-me.dto';

@ApiTags('customers')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Roles('customer')
  @Get('me')
  getMe(@CurrentUser() user: CurrentUserData) {
    return this.customersService.getWithOrders(user.sub);
  }

  @Roles('customer')
  @Put('me')
  updateMe(@CurrentUser() user: CurrentUserData, @Body() dto: UpdateMeDto) {
    return this.customersService.updateMe(user.sub, dto);
  }

  @Roles('staff', 'admin')
  @Get()
  findAll() {
    return this.customersService.findAll();
  }

  @Roles('staff', 'admin')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.customersService.getWithOrders(id);
  }
}
