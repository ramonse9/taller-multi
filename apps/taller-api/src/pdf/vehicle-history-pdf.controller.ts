import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiPropertyOptional,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { OrderPdfAccess } from './order-pdf-access';
import { VehicleHistoryPdfService } from './vehicle-history-pdf.service';

export class VehicleHistoryPdfQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsUUID()
  clientId?: string;
}

@ApiTags('vehicles')
@ApiBearerAuth()
@OrderPdfAccess('vehicle-history')
@Controller('vehicles')
export class VehicleHistoryPdfController {
  constructor(private readonly history: VehicleHistoryPdfService) {}

  @Get(':vehicleId/orders/pdf')
  @Header('Cache-Control', 'private, no-store')
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: 'PDF del historial completo o filtrado por cliente, sin filtros de fecha',
  })
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async generate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Query() query: VehicleHistoryPdfQueryDto,
  ) {
    const { buffer, filename } = await this.history.generate(user, vehicleId, query.clientId);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `inline; filename="${filename}"`,
      length: buffer.length,
    });
  }
}
