import { Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { OrderPdfMode } from './order-pdf-data';
import { OrderPdfDataService } from './order-pdf-data.service';
import { renderOrderPdf } from './order-pdf.template';
import { PdfService } from './pdf.service';

@Injectable()
export class OrderPdfService {
  constructor(
    private readonly data: OrderPdfDataService,
    private readonly pdf: PdfService,
  ) {}

  async generate(user: AuthenticatedUser, id: string, mode: OrderPdfMode) {
    const data = await this.data.getOne(user, id, mode);
    const buffer = await this.pdf.render(data.workshop, (layout) => renderOrderPdf(layout, data));
    const folio = data.order.folio.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'sin-folio';
    return {
      buffer,
      filename: `orden-${mode === 'simple' ? 'simple' : 'servicio'}-${folio}.pdf`,
    };
  }
}
