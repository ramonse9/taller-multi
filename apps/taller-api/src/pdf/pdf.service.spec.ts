import { PdfService } from './pdf.service';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { QueryRunner } from 'typeorm';

describe('PdfService', () => {
  const user = { companyId: 'company-a' } as AuthenticatedUser;
  const query = jest.fn().mockResolvedValue([{ name: 'Taller de prueba' }]);
  const runner = { manager: { query } } as unknown as QueryRunner;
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
    expect(query).toHaveBeenCalledWith(expect.any(String), ['company-a']);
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
