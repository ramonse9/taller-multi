import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { HistoryPageQueryDto, VehicleServiceHistoryDto } from '../orders/dto/history-order.dto';
import { ORDER_FEATURES } from '../orders/order-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  RequiresAnyFeature,
  RequiresFeature,
  SubscriptionGuard,
} from '../../subscriptions/subscription.guard';
import {
  PermissionGuard,
  RequiresAnyPermission,
  RequiresPermissions,
} from '../../permissions/permission.guard';
import { PermissionsService } from '../../permissions/permissions.service';
import {
  CreateVehicleDto,
  UpdateVehicleDto,
  VehicleHistoryQueryDto,
  VehicleHistoryResponseDto,
  VehicleResponseDto,
} from './dto/vehicle.dto';
import { ServiceHistoryService } from '../orders/service-history.service';
import { VehiclesService } from './vehicles.service';

@ApiTags('vehicles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresFeature('vehicle_history')
@Controller('clients/:clientId/vehicles')
export class VehiclesController {
  constructor(
    private readonly vehicles: VehiclesService,
    private readonly permissions: PermissionsService,
  ) {}

  @Get()
  @RequiresPermissions('vehicles.view')
  @ApiOkResponse({ type: VehicleResponseDto, isArray: true })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('clientId', new ParseUUIDPipe({ version: '4' })) clientId: string,
  ): Promise<VehicleResponseDto[]> {
    return this.vehicles.list(user, clientId);
  }

  @Get(':id')
  @RequiresPermissions('vehicles.view')
  @ApiOkResponse({ type: VehicleResponseDto })
  getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('clientId', new ParseUUIDPipe({ version: '4' })) clientId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<VehicleResponseDto> {
    return this.vehicles.getOne(user, clientId, id);
  }

  @Post()
  @RequiresPermissions('vehicles.create')
  @ApiCreatedResponse({ type: VehicleResponseDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('clientId', new ParseUUIDPipe({ version: '4' })) clientId: string,
    @Body() input: CreateVehicleDto,
  ): Promise<VehicleResponseDto> {
    return this.vehicles.create(user, clientId, input);
  }

  @Patch(':id')
  @RequiresAnyPermission('vehicles.edit', 'vehicles.deactivate')
  @ApiOkResponse({ type: VehicleResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('clientId', new ParseUUIDPipe({ version: '4' })) clientId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: UpdateVehicleDto,
  ): Promise<VehicleResponseDto> {
    const editsData = Object.entries(input).some(
      ([field, value]) => field !== 'isActive' && value !== undefined,
    );
    if (editsData) this.permissions.assert(user, 'vehicles.edit');
    if (input.isActive !== undefined) this.permissions.assert(user, 'vehicles.deactivate');
    return this.vehicles.update(user, clientId, id, input);
  }
}

@ApiTags('vehicles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
@RequiresFeature('vehicle_history')
@Controller('vehicles')
export class VehicleHistoryController {
  constructor(
    private readonly vehicles: VehiclesService,
    private readonly visits: ServiceHistoryService,
    private readonly permissions: PermissionsService,
  ) {}

  @Get(':vehicleId/service-history')
  @Header('Cache-Control', 'private, no-store')
  @RequiresAnyFeature(...ORDER_FEATURES)
  @RequiresPermissions('vehicles.view', 'orders.view')
  @ApiOperation({
    summary:
      'Consultar por ID las visitas de un vehículo con o sin número de serie, más recientes primero',
    description:
      'Usa vehicle.id del resultado de búsqueda. Solo devuelve visitas de ese ID en la compañía autenticada; no compara series ni sufijos. Requiere vehicles.view y orders.view. Historial recibe únicamente la proyección de servicio sin importes.',
  })
  @ApiOkResponse({ type: VehicleServiceHistoryDto })
  serviceHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Query() query: HistoryPageQueryDto,
  ): Promise<VehicleServiceHistoryDto> {
    return this.visits.list(user, query, vehicleId);
  }

  @Get('history')
  @RequiresPermissions('vehicles.view')
  @ApiOperation({
    summary: 'Historial compartido por coincidencia exacta de serie dentro de la compañía',
    description:
      'Acepta la serie registrada de 10 o 17 caracteres, sin coincidencia parcial. Mantiene cada vehículo en matches con su propio ID y cliente. Sin orders.view solo entrega vehículos, sin órdenes. Para buscar fragmentos usa GET /service-history?search=... y selecciona el ID del vehículo.',
  })
  @ApiOkResponse({ type: VehicleHistoryResponseDto })
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: VehicleHistoryQueryDto,
  ): Promise<VehicleHistoryResponseDto> {
    return this.vehicles.history(user, query, this.permissions.has(user, 'orders.view'));
  }
}
