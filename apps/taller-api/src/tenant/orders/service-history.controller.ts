import {
  Controller,
  Get,
  Header,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ORDER_FEATURES } from './order-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionGuard, RequiresPermissions } from '../../permissions/permission.guard';
import { RequiresAnyFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import {
  HistoryOrderQueryDto,
  VehicleServiceHistoryDto,
  VehicleServiceVisitDto,
} from './dto/history-order.dto';
import { OrderObservationSummaryDto } from './dto/order-observation.dto';
import { OrderReminderMode } from '../order-reminders/order-reminder.model';
import { ServiceHistoryService } from './service-history.service';

@ApiTags('service-history')
@ApiBadRequestResponse({
  description:
    'En Historial no se permite filtrar por estatus o pago cuando ese seguimiento está desactivado.',
})
@ApiUnauthorizedResponse({ description: 'Sesión inválida o compañía inactiva' })
@ApiForbiddenResponse({ description: 'Se requiere una suscripción autorizada y orders.view' })
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresAnyFeature(...ORDER_FEATURES)
@RequiresPermissions('orders.view')
@Controller('service-history')
export class ServiceHistoryController {
  constructor(private readonly visits: ServiceHistoryService) {}

  @Get()
  @ApiOperation({
    summary: 'Buscar trabajos de ambas modalidades por cliente, placa, serie o folio',
    description:
      'Cada resultado representa una visita y contiene vehicle.id, marca, modelo, placa, serie registrada y customer.id/displayName. Las coincidencias no fusionan vehículos. Para consultar uno seleccionado usa GET /vehicles/:vehicleId/service-history con vehicle.id; agrupa candidatos por ese ID, nunca por serie o sufijo.',
  })
  @ApiOkResponse({ type: VehicleServiceHistoryDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: HistoryOrderQueryDto) {
    return this.visits.list(user, query);
  }

  @Get(':mode/:id/observations')
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: OrderObservationSummaryDto })
  observations(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.visits.observations(user, mode, id);
  }

  @Get(':id')
  @ApiNotFoundResponse({ description: 'La orden no existe en esta compañía' })
  @ApiOperation({
    summary: 'Consultar la parte de servicio de una orden por ID',
    description:
      'view=service_history identifica esta proyección. mode identifica la modalidad original. En Historial, las órdenes monetarias tienen paymentStatus=null y muestran el trabajo, los folios y el kilometraje de entrada sin importes.',
  })
  @ApiOkResponse({ type: VehicleServiceVisitDto })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.visits.getOne(user, id);
  }
}
