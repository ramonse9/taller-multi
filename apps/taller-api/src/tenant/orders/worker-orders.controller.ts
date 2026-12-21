import { Controller, Get, Header, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AllowWorker, JwtAuthGuard, Roles, RolesGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import {
  WorkerOrderDetailDto,
  WorkerOrderPageDto,
  WorkerOrderQueryDto,
} from './dto/worker-order.dto';
import { WorkerOrdersService } from './worker-orders.service';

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
  @ApiOkResponse({ type: WorkerOrderPageDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: WorkerOrderQueryDto) {
    return this.orders.list(user, query);
  }

  @Get(':id')
  @AllowWorker()
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: WorkerOrderDetailDto })
  @ApiNotFoundResponse({ description: 'Orden no encontrada' })
  getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.orders.getOne(user, id);
  }
}
