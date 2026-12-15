import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { PdfService } from './pdf.service';
import { OrderPdfPolicyService } from './order-pdf-policy.service';
import { OrderPdfDataService } from './order-pdf-data.service';
import { OrderPdfController } from './order-pdf.controller';
import { OrderPdfService } from './order-pdf.service';
import { VehicleHistoryPdfDataService } from './vehicle-history-pdf-data.service';
import { VehicleHistoryCustomersController } from './vehicle-history-customers.controller';

import { VehicleHistoryPdfService } from './vehicle-history-pdf.service';
import { VehicleHistoryPdfController } from './vehicle-history-pdf.controller';
import { WorkshopPdfPreviewController } from './workshop-pdf-preview.controller';

@Module({
  imports: [TenantModule],
  controllers: [
    OrderPdfController,
    VehicleHistoryCustomersController,
    VehicleHistoryPdfController,
    WorkshopPdfPreviewController,
  ],
  providers: [
    PdfService,
    VehicleHistoryPdfService,
    OrderPdfPolicyService,
    OrderPdfDataService,
    OrderPdfService,
    VehicleHistoryPdfDataService,
  ],
  exports: [PdfService, OrderPdfPolicyService, OrderPdfDataService, VehicleHistoryPdfDataService],
})
export class PdfModule {}
