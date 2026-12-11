import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { OrderPdfAccess } from './order-pdf-access';
import { VehicleHistoryCustomersDto } from './vehicle-history-pdf-data';
import { VehicleHistoryPdfDataService } from './vehicle-history-pdf-data.service';

@ApiTags('vehicles')
@ApiBearerAuth()
@OrderPdfAccess('vehicle-history')
@Controller('vehicles')
export class VehicleHistoryCustomersController {
  constructor(private readonly history: VehicleHistoryPdfDataService) {}

  @Get(':vehicleId/service-history/customers')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Clientes asociados y conteos de todo el historial del vehículo',
    description:
      'Incluye ambas modalidades, sin paginación ni filtros. Usa el cliente registrado en cada orden, nunca el propietario actual. Requiere vehicles.view y orders.view, incluido Historial.',
  })
  @ApiOkResponse({ type: VehicleHistoryCustomersDto })
  @ApiBadRequestResponse({ description: 'ID inválido o parámetros de consulta no admitidos' })
  @ApiUnauthorizedResponse({ description: 'Sesión inválida o compañía inactiva' })
  @ApiForbiddenResponse({
    description: 'Permisos de consulta o capacidades del plan insuficientes',
  })
  @ApiNotFoundResponse({ description: 'Vehículo no encontrado en el taller' })
  customers(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Query() query: Record<string, unknown>,
  ) {
    if (Object.keys(query).length)
      throw new BadRequestException('El resumen no admite filtros ni paginación');
    return this.history.getCustomerSummary(user, vehicleId);
  }
}
