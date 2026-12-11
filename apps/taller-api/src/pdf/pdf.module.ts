import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { PdfService } from './pdf.service';
import { OrderPdfPolicyService } from './order-pdf-policy.service';
import { OrderPdfDataService } from './order-pdf-data.service';
import { OrderPdfController } from './order-pdf.controller';
import { OrderPdfService } from './order-pdf.service';

@Module({
  imports: [TenantModule],
  controllers: [OrderPdfController],
  providers: [PdfService, OrderPdfPolicyService, OrderPdfDataService, OrderPdfService],
  exports: [PdfService, OrderPdfPolicyService, OrderPdfDataService],
})
export class PdfModule {}
