import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { PdfService } from './pdf.service';
import { OrderPdfPolicyService } from './order-pdf-policy.service';

import { OrderPdfDataService } from './order-pdf-data.service';

@Module({
  imports: [TenantModule],
  providers: [PdfService, OrderPdfPolicyService, OrderPdfDataService],
  exports: [PdfService, OrderPdfPolicyService, OrderPdfDataService],
})
export class PdfModule {}
