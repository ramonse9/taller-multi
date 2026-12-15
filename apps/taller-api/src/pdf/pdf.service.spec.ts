import { PdfService } from './pdf.service';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { Company } from '../companies/entities/company.entity';
import { QueryRunner } from 'typeorm';
import { pdfText } from '../../test/helpers/pdf-text';

describe('PdfService', () => {
  const user = { companyId: 'company-a' } as AuthenticatedUser;
  const findOneOrFail = jest.fn().mockResolvedValue(
    Object.assign(new Company(), {
      name: 'Taller de prueba',
      displayName: ' ',
      contactAddress: ' ',
      contactPhone: null,
      contactEmail: null,
    }),
  );
  const runner = { manager: { findOneOrFail } } as unknown as QueryRunner;
  const tenant = {
    run: jest.fn((_user: AuthenticatedUser, work: (runner: QueryRunner) => Promise<string>) =>
      work(runner),
    ),
  };
  const logos = { read: jest.fn() };
  const service = new PdfService(
    tenant as unknown as TenantSessionService,
    logos as unknown as CompanyLogoService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    logos.read.mockRejectedValue(new Error('unavailable'));
  });

  it('generates a letter PDF without a logo, scoped to the authenticated company', async () => {
    const bytes = await service.generate(user, (layout) => layout.text('Trabajo realizado'));
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(bytes.toString('latin1')).toContain('/MediaBox [0 0 612 792]');
    expect(findOneOrFail).toHaveBeenCalledWith(
      Company,
      expect.objectContaining({ where: { id: 'company-a' } }),
    );
    expect(pdfText(bytes)).toMatch(/^Taller de prueba\nTrabajo realizado\nGenerado /);
    expect(logos.read).toHaveBeenCalledWith(user);
  });

  it('paginates long cells and repeats headers without overflowing the footer', async () => {
    let pages = 0;
    const bytes = await service.generate(user, (layout) => {
      layout.table(
        ['Descripción', 'Importe'],
        [['Texto extenso '.repeat(1000), layout.money('125.50')]],
      );
      pages = layout.document.bufferedPageRange().count;
      expect(layout.document.y).toBeLessThan(740);
    });
    expect(pages).toBeGreaterThan(2);
    expect(bytes.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(pages);
  });

  it('repeats a long workshop header on automatic page breaks without clipping the text', async () => {
    const address = `${'Avenida de los Talleres '.repeat(11)} Fin de dirección`;
    const email = `${'contacto'.repeat(8)}@${'taller'.repeat(9)}.${'servicio'.repeat(7)}.example.com`;
    const bytes = await service.render(
      {
        name: `${'Taller Mecánico del Pacífico '.repeat(4)} Sucursal Norte`,
        contactAddress: address,
        contactPhone: '+52 (669) 555-0100',
        contactEmail: email,
        logo: null,
      },
      (layout) => {
        expect(layout.document.y).toBeGreaterThan(116);
        layout.text(`${'Trabajo y diagnóstico. '.repeat(800)} Fin de trabajo`);
      },
    );
    const pages = bytes.toString('latin1').match(/\/Type \/Page\b/g)!.length;
    const text = pdfText(bytes);
    expect(pages).toBeGreaterThan(2);
    expect(text.match(/Sucursal Norte/g)).toHaveLength(pages);
    expect(text.match(/Fin de dirección/g)).toHaveLength(pages);
    expect(text.match(/\+52 \(669\) 555-0100/g)).toHaveLength(pages);
    expect(text.replaceAll('\n', '')).toContain(email);
    expect(text).toContain('Fin de trabajo');
  });

  it('continues with an invalid image and propagates rendering failures', async () => {
    logos.read.mockResolvedValue(Buffer.from('invalid'));
    await expect(
      service.generate(user, (layout) => layout.text('Contenido')),
    ).resolves.toBeInstanceOf(Buffer);
    await expect(
      service.generate(user, () => {
        throw new Error('render failed');
      }),
    ).rejects.toThrow('render failed');
  });

  it('does not generate a PDF when tenant authorization fails', async () => {
    tenant.run.mockRejectedValueOnce(new Error('Unauthorized'));
    await expect(service.generate(user, () => undefined)).rejects.toThrow('Unauthorized');
    expect(logos.read).not.toHaveBeenCalled();
  });
});
