import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionGuard, RequiresPermissions } from '../../permissions/permission.guard';
import { RequiresAnyFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import {
  HistoryOrderQueryDto,
  VehicleServiceHistoryDto,
  VehicleServiceVisitDto,
} from './dto/history-order.dto';
import { ServiceHistoryService } from './service-history.service';

@ApiTags('service-history')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresAnyFeature('history_orders', 'service_orders')
@RequiresPermissions('orders.view')
@Controller('service-history')
export class ServiceHistoryController {
  constructor(private readonly visits: ServiceHistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar trabajos de ambas modalidades por cliente, vehículo o folio' })
  @ApiOkResponse({ type: VehicleServiceHistoryDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: HistoryOrderQueryDto) {
    return this.visits.list(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar la parte de servicio de una orden por ID' })
  @ApiOkResponse({ type: VehicleServiceVisitDto })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.visits.getOne(user, id);
  }
}
