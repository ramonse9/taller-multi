import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ORDER_FEATURES } from './order-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionGuard, RequiresPermissions } from '../../permissions/permission.guard';
import {
  RequiresAnyFeature,
  RequiresFeature,
  SubscriptionGuard,
} from '../../subscriptions/subscription.guard';
import {
  CorrectServiceVisitDto,
  HistoryOrderQueryDto,
  VehicleServiceHistoryDto,
  VehicleServiceVisitDto,
} from './dto/history-order.dto';
import { OrderObservationSummaryDto } from './dto/order-observation.dto';
import { ChangeOrderAssigneeDto } from './dto/order.dto';
import { OrderReminderMode } from '../order-reminders/order-reminder.model';
import { ServiceHistoryService } from './service-history.service';

@ApiTags('service-history')
@ApiBadRequestResponse({
  description:
    'En Historial no se permite filtrar por estatus o pago cuando ese seguimiento está desactivado.',
})
@ApiUnauthorizedResponse({ description: 'Sesión inválida o compañía inactiva' })
@ApiForbiddenResponse({ description: 'Suscripción o permisos insuficientes' })
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresAnyFeature(...ORDER_FEATURES)
@RequiresPermissions('orders.view')
@Controller('service-history')
export class ServiceHistoryController {
  constructor(private readonly visits: ServiceHistoryService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Buscar trabajos de ambas modalidades por cliente, placa, serie o folio',
    description:
      'Cada resultado representa una visita y contiene vehicle.id, marca, modelo, placa, serie registrada y customer.id/displayName. Las coincidencias no fusionan vehículos. Para consultar uno seleccionado usa GET /vehicles/:vehicleId/service-history con vehicle.id; agrupa candidatos por ese ID, nunca por serie o sufijo.',
  })
  @ApiOkResponse({ type: VehicleServiceHistoryDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: HistoryOrderQueryDto) {
    return this.visits.list(user, query);
  }

  @Patch('monetary/:id')
  @RequiresFeature('history_orders')
  @RequiresPermissions('orders.edit')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Corregir los datos operativos de una orden de servicio anterior desde Historial',
    description:
      'Permite folio externo, kilometraje y trabajo realizado. Los campos omitidos se conservan. El texto corregido se guarda aparte de los conceptos originales.',
  })
  @ApiNoContentResponse({ description: 'Corrección guardada' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o servicio no editable' })
  @ApiNotFoundResponse({ description: 'Orden de servicio no encontrada' })
  correctService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: CorrectServiceVisitDto,
  ) {
    return this.visits.correctService(user, id, input);
  }

  @Patch(':mode/:id/assignee')
  @RequiresPermissions('orders.edit')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'mode', enum: OrderReminderMode })
  @ApiOperation({
    summary: 'Cambiar únicamente el responsable de una orden de cualquier paquete',
    description:
      'Usa la modalidad original de la orden. Admite órdenes terminadas o pagadas y excluye las canceladas.',
  })
  @ApiNoContentResponse({ description: 'Responsable actualizado' })
  @ApiBadRequestResponse({ description: 'Orden cancelada, responsable obligatorio o datos inválidos' })
  @ApiNotFoundResponse({ description: 'La orden no existe en esta modalidad del taller' })
  @ApiUnprocessableEntityResponse({ description: 'El colaborador debe estar activo en el taller' })
  assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ChangeOrderAssigneeDto,
  ) {
    return this.visits.assign(user, mode, id, input.assigneeId);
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
  @Header('Cache-Control', 'private, no-store')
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
