import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard, Roles, RolesGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionGuard, RequiresPermissions } from '../../permissions/permission.guard';
import { ORDER_REMINDER_WRITE_PERMISSIONS } from '../../permissions/permission-policies';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { RequiresAnyFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import {
  CreateOrderReminderDto,
  OrderReminderResponseDto,
  ResolveOrderReminderDto,
  UpdateOrderReminderDto,
} from './dto/order-reminder.dto';
import { OrderReminderNotificationsDto } from './dto/order-reminder-notifications.dto';
import { OrderReminderMode } from './order-reminder.model';
import { OrderRemindersService } from './order-reminders.service';

@ApiTags('order-reminders')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Plan o permisos insuficientes' })
@ApiNotFoundResponse({ description: 'Orden o recordatorio no encontrado' })
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard, PermissionGuard)
@Roles(PlatformRole.CompanyAdmin, PlatformRole.Admin, PlatformRole.User)
@RequiresAnyFeature('history_orders', 'service_orders')
@Controller('order-reminders')
export class OrderRemindersController {
  constructor(private readonly reminders: OrderRemindersService) {}

  @Get('notifications')
  @Header('Cache-Control', 'private, no-store')
  @RequiresPermissions('orders.view')
  @ApiOperation({ summary: 'Consultar recordatorios pendientes para la campana' })
  @ApiOkResponse({ type: OrderReminderNotificationsDto })
  notifications(@CurrentUser() user: AuthenticatedUser): Promise<OrderReminderNotificationsDto> {
    return this.reminders.notifications(user);
  }

  @Get(':mode/:orderId')
  @Header('Cache-Control', 'private, no-store')
  @RequiresPermissions('orders.view')
  @ApiOperation({ summary: 'Listar todos los recordatorios de una orden, incluidos los resueltos' })
  @ApiOkResponse({ type: [OrderReminderResponseDto] })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.reminders.list(user, mode, orderId);
  }

  @Post(':mode/:orderId')
  @RequiresPermissions(...ORDER_REMINDER_WRITE_PERMISSIONS)
  @ApiOperation({ summary: 'Agregar un recordatorio pendiente a una orden' })
  @ApiCreatedResponse({ type: OrderReminderResponseDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() input: CreateOrderReminderDto,
  ) {
    return this.reminders.create(user, mode, orderId, input);
  }

  @Patch(':mode/:orderId/:reminderId')
  @RequiresPermissions(...ORDER_REMINDER_WRITE_PERMISSIONS)
  @ApiOperation({ summary: 'Editar el mensaje o reprogramar un recordatorio pendiente' })
  @ApiOkResponse({ type: OrderReminderResponseDto })
  @ApiConflictResponse({ description: 'El recordatorio ya está atendido o cancelado' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
    @Body() input: UpdateOrderReminderDto,
  ) {
    return this.reminders.update(user, mode, orderId, reminderId, input);
  }

  @Patch(':mode/:orderId/:reminderId/status')
  @RequiresPermissions(...ORDER_REMINDER_WRITE_PERMISSIONS)
  @ApiOperation({ summary: 'Marcar un recordatorio pendiente como atendido o cancelado' })
  @ApiOkResponse({ type: OrderReminderResponseDto })
  @ApiConflictResponse({ description: 'El recordatorio ya está atendido o cancelado' })
  resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mode', new ParseEnumPipe(OrderReminderMode)) mode: OrderReminderMode,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
    @Body() input: ResolveOrderReminderDto,
  ) {
    return this.reminders.resolve(user, mode, orderId, reminderId, input);
  }
}
