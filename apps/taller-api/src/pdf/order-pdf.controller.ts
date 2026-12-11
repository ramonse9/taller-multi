import { Controller, Get, Header, Param, ParseUUIDPipe, StreamableFile } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { OrderPdfAccess } from './order-pdf-access';
import { OrderPdfMode } from './order-pdf-data';
import { OrderPdfService } from './order-pdf.service';

@ApiTags('order-pdf')
@ApiBearerAuth()
@ApiProduces('application/pdf')
@ApiOkResponse({ description: 'PDF de la orden', schema: { type: 'string', format: 'binary' } })
@ApiBadRequestResponse({ description: 'ID inválido' })
@ApiUnauthorizedResponse({ description: 'Autenticación requerida' })
@ApiForbiddenResponse({ description: 'Rol, permiso o plan insuficiente' })
@ApiNotFoundResponse({ description: 'Orden no encontrada en la compañía' })
@OrderPdfAccess('order')
@Controller()
export class OrderPdfController {
  constructor(private readonly orders: OrderPdfService) {}

  @Get('orders/:id/pdf')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'PDF de una orden, con vista técnica para el plan Historial' })
  monetary(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.generate(user, id, 'monetary');
  }

  @Get('history-orders/:id/pdf')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'PDF de una orden simple' })
  simple(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.generate(user, id, 'simple');
  }

  private async generate(user: AuthenticatedUser, id: string, mode: OrderPdfMode) {
    const { buffer, filename } = await this.orders.generate(user, id, mode);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `inline; filename="${filename}"`,
      length: buffer.length,
    });
  }
}
