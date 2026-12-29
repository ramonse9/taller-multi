import { CreateOrderObservationsDto, OrderObservationDto } from './dto/order-observation.dto';
import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AllowWorker, JwtAuthGuard, Roles, RolesGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import {
  WorkerOrderDetailDto,
  WorkerOrderPageDto,
  WorkerOrderQueryDto,
  WorkerObservationSummaryDto,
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

  @Get(':id/observations')
  @AllowWorker()
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: WorkerObservationSummaryDto })
  @ApiNotFoundResponse({ description: 'Orden no encontrada' })
  observationSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.orders.observationSummary(user, id);
  }

  @Post(':id/observations')
  @AllowWorker()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Agregar observaciones internas sin afectar cobros, inventario ni facturación',
  })
  @ApiCreatedResponse({ type: [OrderObservationDto] })
  @ApiNotFoundResponse({ description: 'Orden no encontrada' })
  addObservations(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: CreateOrderObservationsDto,
  ) {
    return this.orders.addObservations(user, id, input);
  }
}
