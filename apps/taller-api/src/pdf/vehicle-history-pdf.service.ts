import { Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { PdfService } from './pdf.service';
import { VehicleHistoryPdfDataService } from './vehicle-history-pdf-data.service';
import { renderVehicleHistoryPdf } from './vehicle-history-pdf.template';

@Injectable()
export class VehicleHistoryPdfService {
  constructor(
    private readonly data: VehicleHistoryPdfDataService,
    private readonly pdf: PdfService,
  ) {}

  async generate(user: AuthenticatedUser, vehicleId: string, clientId?: string) {
    const data = await this.data.getHistory(user, vehicleId, clientId);
    const buffer = await this.pdf.render(data.workshop, (layout) =>
      renderVehicleHistoryPdf(layout, data),
    );
    const safeId = vehicleId.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 36);
    return { buffer, filename: `historial-vehiculo-${safeId}${clientId ? '-cliente' : ''}.pdf` };
  }
}
