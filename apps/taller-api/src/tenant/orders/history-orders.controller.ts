import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiBadRequestResponse,
  ApiUnprocessableEntityResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ORDER_FEATURES } from './order-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  RequiresAnyFeature,
  RequiresFeature,
  SubscriptionGuard,
} from '../../subscriptions/subscription.guard';
import {
  PermissionGuard,
  RequiresPermissions,
  RequiresAnyPermission,
} from '../../permissions/permission.guard';
import {
  ORDER_PAYMENT_PERMISSIONS,
  ORDER_REMINDER_WRITE_PERMISSIONS,
} from '../../permissions/permission-policies';
import { PermissionsService } from '../../permissions/permissions.service';
import { ChangeOrderStatusDto, OrderStatus } from './dto/order.dto';
import {
  ChangeHistoryPaymentDto,
  CreateHistoryOrderDto,
  HistoryOrderDetailDto,
  HistoryOrderQueryDto,
  PaginatedHistoryOrdersDto,
  UpdateHistoryOrderDto,
} from './dto/history-order.dto';
import { HistoryOrdersService } from './history-orders.service';

@ApiTags('history-orders')
@ApiForbiddenResponse({ description: 'Capacidad del plan o permiso insuficiente' })
@ApiBadRequestResponse({
  description:
    'Seguimiento desactivado: no se permite modificar ni filtrar ese dato. null en respuestas significa Sin seguimiento.',
})
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresAnyFeature(...ORDER_FEATURES)
@Controller('history-orders')
export class HistoryOrdersController {
  constructor(
    private readonly orders: HistoryOrdersService,
    private readonly permissions: PermissionsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @RequiresPermissions('orders.view')
  @ApiOperation({ summary: 'Consultar órdenes simples, de la más reciente a la más antigua' })
  @ApiOkResponse({ type: PaginatedHistoryOrdersDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: HistoryOrderQueryDto) {
    return this.orders.list(user, query);
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @ApiNotFoundResponse({ description: 'No existe una orden simple con este ID en la compañía' })
  @RequiresPermissions('orders.view')
  @ApiOkResponse({ type: HistoryOrderDetailDto })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.getOne(user, id);
  }

  @Post()
  @ApiBadRequestResponse({
    description: 'Texto inválido o campos ajenos a la orden simple, incluidos precios e importes',
  })
  @ApiUnprocessableEntityResponse({
    description: 'Cliente y vehículo deben estar activos y relacionados en esta compañía',
  })
  @ApiBody({
    type: CreateHistoryOrderDto,
    examples: {
      simple: {
        value: {
          customerId: '4435b072-b994-47bb-9466-a24eff9c360f',
          vehicleId: '071a1750-2f85-4ee8-b2ec-09821ed1061f',
          externalFolio: 'T-084',
          mileageKm: 82400,
          workPerformed: 'Cambio de bomba de agua.\nRevisión de mangueras.',
        },
      },
    },
  })
  @RequiresFeature('history_orders')
  @RequiresPermissions('orders.create')
  @ApiOperation({
    summary:
      'Crear orden simple. Folio y fecha automáticos; estatus y pago iniciales solo si su seguimiento está activo.',
  })
  @ApiCreatedResponse({ type: HistoryOrderDetailDto })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateHistoryOrderDto) {
    if (input.reminder) {
      for (const permission of ORDER_REMINDER_WRITE_PERMISSIONS) {
        this.permissions.assert(user, permission);
      }
    }
    return this.orders.create(user, input);
  }

  @Patch(':id')
  @ApiBody({
    type: UpdateHistoryOrderDto,
    examples: {
      intake: { value: { mileageKm: 82500, externalFolio: null } },
      simple: { value: { workPerformed: 'Cambio de bomba de agua.\nRevisión de mangueras.' } },
    },
  })
  @RequiresPermissions('orders.edit')
  @ApiOperation({
    summary:
      'Editar una orden simple: si el seguimiento operativo está activo, requiere En proceso o Sin seguimiento',
  })
  @ApiOkResponse({ type: HistoryOrderDetailDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateHistoryOrderDto,
  ) {
    return this.orders.update(user, id, input);
  }

  @Patch(':id/payment-status')
  @ApiBody({
    type: ChangeHistoryPaymentDto,
    examples: { simple: { value: { paymentStatus: 'deposit' } } },
  })
  @RequiresAnyPermission(...ORDER_PAYMENT_PERMISSIONS)
  @ApiOperation({ summary: 'Corregir el pago informativo de la orden simple' })
  @ApiOkResponse({ type: HistoryOrderDetailDto })
  payment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ChangeHistoryPaymentDto,
  ) {
    return this.orders.changePayment(user, id, input.paymentStatus);
  }

  @Post(':id/status')
  @HttpCode(200)
  @RequiresPermissions('orders.change_status')
  @ApiOkResponse({ type: HistoryOrderDetailDto })
  status(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ChangeOrderStatusDto,
  ) {
    if (input.status === OrderStatus.Cancelled) this.permissions.assert(user, 'orders.cancel');
    return this.orders.changeStatus(user, id, input.status);
  }
}
