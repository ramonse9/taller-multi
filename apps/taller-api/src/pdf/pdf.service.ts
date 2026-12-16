import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { readLogoDimensions } from '../tenant/company-logo/logo-image';
import { UpdateWorkshopInformationDto } from '../tenant/workshop-information/dto/workshop-information.dto';
import { PdfLayout } from './pdf-layout';
import { PdfWorkshop, readPdfWorkshop } from './pdf-workshop';

@Injectable()
export class PdfService {
  constructor(
    private readonly tenant: TenantSessionService,
    private readonly logos: CompanyLogoService,
  ) {}

  async generate(
    user: AuthenticatedUser,
    render: (layout: PdfLayout) => void,
    { draft, temporaryLogo }: { draft?: UpdateWorkshopInformationDto; temporaryLogo?: Buffer } = {},
  ): Promise<Buffer> {
    const workshop = await this.tenant.run(user, (runner) =>
      readPdfWorkshop(runner, user.companyId!, draft),
    );
    if (temporaryLogo) {
      workshop.logo = temporaryLogo;
    } else {
      try {
        workshop.logo = await this.logos.read(user);
      } catch {
        // Branding is optional. Tenant authorization above remains mandatory.
      }
    }
    return this.render(workshop, render);
  }

  /** Render trusted data already loaded by an authorized tenant query. No I/O or storage. */
  async render(workshop: PdfWorkshop, render: (layout: PdfLayout) => void): Promise<Buffer> {
    const logoDimensions = workshop.logo
      ? await readLogoDimensions(workshop.logo).catch(() => null)
      : null;
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 116, bottom: 74, left: 42, right: 42 },
      autoFirstPage: false,
      bufferPages: true,
    });
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('error', reject);
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      try {
        const layout = new PdfLayout(doc, workshop, new Date(), logoDimensions);
        render(layout);
        layout.finish();
        doc.end();
      } catch (error) {
        doc.destroy();
        reject(error instanceof Error ? error : new Error('PDF rendering failed'));
      }
    });
  }
}
