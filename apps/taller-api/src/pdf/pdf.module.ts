import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { PdfService } from './pdf.service';

@Module({
  imports: [TenantModule],
  providers: [PdfService],
  exports: [PdfService],
})
export class PdfModule {}
