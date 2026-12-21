import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AllowWorker, JwtAuthGuard, Roles, RolesGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { WorkerOrdersService } from './worker-orders.service';
import { HistoryPageQueryDto } from './dto/history-order.dto';

@ApiTags('worker-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PlatformRole.Worker)
@Controller('worker-orders')
export class WorkerOrdersController {
  constructor(private readonly orders: WorkerOrdersService) {}

  @Get()
  @AllowWorker()
  @Header('Cache-Control', 'private, no-store')
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: HistoryPageQueryDto) {
    return this.orders.list(user, query);
  }
}
