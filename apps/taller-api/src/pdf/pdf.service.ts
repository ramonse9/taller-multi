import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { PdfLayout } from './pdf-layout';

@Injectable()
export class PdfService {
  constructor(
    private readonly tenant: TenantSessionService,
    private readonly logos: CompanyLogoService,
  ) {}

  async generate(user: AuthenticatedUser, render: (layout: PdfLayout) => void): Promise<Buffer> {
    const name = await this.tenant.run(user, async (runner) => {
      const [company] = await runner.manager.query<{ name: string }[]>(
        'SELECT name FROM public.companies WHERE id = $1',
        [user.companyId],
      );
      return company!.name;
    });
    let logo: Buffer | null = null;
    try {
      logo = await this.logos.read(user);
    } catch {
      // Branding is optional. Tenant authorization above remains mandatory.
    }
    return this.render({ name, logo }, render);
  }

  /** Render trusted data already loaded by an authorized tenant query. No I/O or storage. */
  render(
    workshop: { name: string; logo: Buffer | null },
    render: (layout: PdfLayout) => void,
  ): Promise<Buffer> {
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
        const layout = new PdfLayout(doc, workshop.name, workshop.logo, new Date());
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
