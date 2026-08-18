import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { StatisticsService } from './statistics.service';
import { RevenueQueryDto } from './dto/revenue-query.dto';

@ApiTags('statistics')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('staff', 'admin')
@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('summary')
  summary() {
    return this.statisticsService.summary();
  }

  @Get('revenue')
  revenue(@Query() query: RevenueQueryDto) {
    return this.statisticsService.revenue(query);
  }
}
