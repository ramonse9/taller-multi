import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { RequiresFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import {
  PermissionGuard,
  RequiresAnyPermission,
  RequiresPermissions,
} from '../../permissions/permission.guard';
import { PermissionsService } from '../../permissions/permissions.service';
import {
  ORDER_MANUAL_COST_PERMISSIONS,
  ORDER_PAYMENT_PERMISSIONS,
  ORDER_REMINDER_WRITE_PERMISSIONS,
} from '../../permissions/permission-policies';
import {
  ChangeOrderStatusDto,
  ChangeOrderPaymentStatusDto,
  CreateOrderDto,
  CreateOrderNoteDto,
  OrderNoteResponseDto,
  OrderQueryDto,
  OrderResponseDto,
  PaginatedOrdersResponseDto,
  UpdateOrderDto,
  OrderStatus,
  OrderSummaryResponseDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresFeature('service_orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly permissions: PermissionsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @RequiresPermissions('orders.view')
  @ApiOperation({ summary: 'Listar órdenes de servicio de la compañía' })
  @ApiOkResponse({ type: PaginatedOrdersResponseDto })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OrderQueryDto,
  ): Promise<PaginatedOrdersResponseDto> {
    return this.orders.list(user, query).then((result) => {
      if (!this.permissions.has(user, 'catalog.view_costs')) {
        result.items.forEach((order) => this.redactOrderCosts(order));
      }
      return result;
    });
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @RequiresPermissions('orders.view')
  @ApiOperation({ summary: 'Consultar orden, conceptos, notas e historial' })
  @ApiOkResponse({ type: OrderResponseDto })
  getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<OrderResponseDto> {
    return this.secureOrder(user, this.orders.getOne(user, id));
  }

  @Post()
  @ApiBody({
    type: CreateOrderDto,
    examples: {
      monetary: {
        value: {
          customerId: '4435b072-b994-47bb-9466-a24eff9c360f',
          vehicleId: '071a1750-2f85-4ee8-b2ec-09821ed1061f',
          externalFolio: 'T-084',
          mileageKm: 82400,
          items: [{ kind: 'service', description: 'Afinación', quantity: 1, unitPrice: 250 }],
        },
      },
    },
  })
  @RequiresPermissions('orders.create')
  @ApiOperation({ summary: 'Crear una orden con conceptos de catálogo o captura libre' })
  @ApiCreatedResponse({ type: OrderResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Cliente o vehículo inactivo, inexistente o sin relación',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    if (input.reminder) {
      for (const permission of ORDER_REMINDER_WRITE_PERMISSIONS) {
        this.permissions.assert(user, permission);
      }
    }
    return this.secureOrder(user, this.orders.create(user, input));
  }

  @Patch(':id')
  @ApiBody({
    type: UpdateOrderDto,
    examples: {
      intake: { value: { mileageKm: 82500, externalFolio: null } },
      monetary: {
        value: {
          items: [{ kind: 'service', description: 'Afinación', quantity: 1, unitPrice: 250 }],
        },
      },
    },
  })
  @RequiresPermissions('orders.edit')
  @ApiOperation({
    summary:
      'Actualizar cliente, vehículo, folio externo, kilometraje o conceptos de una orden editable',
  })
  @ApiOkResponse({ type: OrderResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: UpdateOrderDto,
  ): Promise<OrderResponseDto> {
    return this.secureOrder(user, this.orders.update(user, id, input));
  }

  @Post(':id/status')
  @RequiresPermissions('orders.change_status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cambiar el estado y registrar el historial de la orden' })
  @ApiOkResponse({ type: OrderResponseDto })
  changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: ChangeOrderStatusDto,
  ): Promise<OrderResponseDto> {
    if (input.status === OrderStatus.Cancelled) this.permissions.assert(user, 'orders.cancel');
    return this.secureOrder(user, this.orders.changeStatus(user, id, input));
  }

  @Patch(':id/payment-status')
  @ApiBody({
    type: ChangeOrderPaymentStatusDto,
    examples: { monetary: { value: { isPaid: true } } },
  })
  @RequiresAnyPermission(...ORDER_PAYMENT_PERMISSIONS)
  @ApiOperation({
    summary: 'Marcar una orden como pagada o pendiente',
    description:
      'Disponible para usuarios con permiso para editar órdenes o administrar su estado de cobro.',
  })
  @ApiOkResponse({ type: OrderResponseDto })
  changePaymentStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: ChangeOrderPaymentStatusDto,
  ): Promise<OrderResponseDto> {
    this.permissions.assertAny(user, ORDER_PAYMENT_PERMISSIONS);
    return this.secureOrder(user, this.orders.changePaymentStatus(user, id, input));
  }

  @Post(':id/notes')
  @RequiresPermissions('orders.add_notes')
  @ApiOperation({ summary: 'Agregar una nota a la orden' })
  @ApiCreatedResponse({ type: OrderNoteResponseDto })
  addNote(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: CreateOrderNoteDto,
  ): Promise<OrderNoteResponseDto> {
    return this.orders.addNote(user, id, input);
  }

  private async secureOrder(
    user: AuthenticatedUser,
    response: Promise<OrderResponseDto>,
  ): Promise<OrderResponseDto> {
    const order = await response;
    if (!this.permissions.has(user, 'catalog.view_costs')) {
      this.redactOrderCosts(order, this.permissions.hasAny(user, ORDER_MANUAL_COST_PERMISSIONS));
    }
    return order;
  }

  private redactOrderCosts(order: OrderSummaryResponseDto, preserveManualOrderCosts = false): void {
    order.totalCost = null;
    order.grossProfit = null;
    if ('items' in order) {
      for (const item of (order as OrderResponseDto).items) {
        if (!preserveManualOrderCosts || item.productServiceId !== null) {
          item.unitCost = null;
          item.costAmount = null;
        }
        item.costLayers = [];
      }
    }
  }
}
