import { ForbiddenException } from '@nestjs/common';
import * as sharpModule from 'sharp';
import { pdfText } from '../../test/helpers/pdf-text';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { OrderStatus } from '../tenant/orders/dto/order.dto';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { OrderPdfData } from './order-pdf-data';
import { OrderPdfDataService } from './order-pdf-data.service';
import { OrderPdfService } from './order-pdf.service';
import { PdfService } from './pdf.service';

// Match the CommonJS factory used by the logo image service.
const sharp = sharpModule as unknown as typeof sharpModule.default;

describe('OrderPdfService', () => {
  const user = { companyId: 'tenant-a' } as AuthenticatedUser;
  const getOne = jest.fn();
  // Rendering must reuse the workshop projection without loading the logo a second time.
  const read = jest.fn();
  const run = jest.fn();
  const pdf = new PdfService(
    { run } as unknown as TenantSessionService,
    { read } as unknown as CompanyLogoService,
  );
  const service = new OrderPdfService({ getOne } as unknown as OrderPdfDataService, pdf);
  let data: OrderPdfData;

  beforeEach(() => {
    jest.clearAllMocks();
    data = {
      workshop: {
        name: 'Taller del Pacífico',
        contactAddress: null,
        contactPhone: null,
        contactEmail: null,
        logoSize: 'medium',
        logo: null,
      },
      order: {
        id: 'order-a',
        mode: 'monetary',
        folio: '42',
        externalFolio: 'EXT-90',
        openedAt: new Date('2026-12-15T00:00:00Z'),
        status: OrderStatus.Completed,
        mileageKm: 0,
        customer: { id: 'client', type: 'person', displayName: 'María López', phone: '6671234567' },
        vehicle: {
          id: 'car',
          brandName: 'Toyota',
          modelName: 'Corolla',
          year: 2020,
          color: 'Azul',
          licensePlate: 'ABC-123',
          numeroSerie: 'SERIE-123',
        },
        workPerformed: 'Cambio de aceite',
        items: [
          {
            kind: 'service',
            description: 'Cambio de aceite',
            quantity: '2.000',
            unitSymbol: 'pza',
            unitPrice: '150.00',
            amount: '300.00',
            affectsOrderTotal: true,
          },
          {
            kind: 'product',
            description: 'Pieza del cliente',
            quantity: '1.000',
            affectsOrderTotal: false,
            amount: '0.00',
          },
        ],
        subtotal: '300.00',
        total: '300.00',
      },
    };
    getOne.mockImplementation(() => Promise.resolve(data));
  });

  it('renders the authorized order, separate folios, real fields and amounts in letter format', async () => {
    const { buffer, filename } = await service.generate(user, 'order-a', 'monetary');
    const text = pdfText(buffer);
    for (const value of [
      'Taller del Pacífico',
      'Folio interno: 42',
      'Folio externo: EXT-90',
      'María López',
      '6671234567',
      'Toyota Corolla',
      'ABC-123',
      'SERIE-123',
      'Kilometraje: 0 km',
      'Estado: Terminada',
      'Cambio de aceite',
      '$300.00',
      'No cobrable',
      'Página 1 de 1',
      'Generado',
    ])
      expect(text).toContain(value);
    expect(text.split('\n')).toContain('Martes 15 de Diciembre, 2026');
    expect(text).not.toContain('Fecha de apertura');
    expect(buffer.toString('latin1')).toContain('/MediaBox [0 0 612 792]');
    expect(filename).toBe('orden-servicio-42.pdf');
    expect(getOne).toHaveBeenCalledWith(user, 'order-a', 'monetary');
    expect(read).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('prints technical projections and simple orders without monetary labels or empty optional fields', async () => {
    delete data.order.total;
    delete data.order.subtotal;
    data.order.items = data.order.items.map(({ kind, description }) => ({ kind, description }));
    data.order.externalFolio = null;
    data.order.customer = null;
    data.order.status = null;
    data.order.mileageKm = null;
    data.order.vehicle.licensePlate = null;
    data.order.vehicle.numeroSerie = null;
    const technical = pdfText((await service.generate(user, 'order-a', 'monetary')).buffer);
    expect(technical).toContain('Cambio de aceite');
    expect(technical).not.toMatch(
      /Precio|Importe|Subtotal|Total|\$|Cantidad|Folio externo|Cliente|Estado:|Placas:|Número de serie|Kilometraje/,
    );
    data.order.mode = 'simple';
    data.order.items = [];
    data.order.workPerformed = 'Revisión del motor\nSin fugas';
    const simple = await service.generate(user, 'order-a', 'simple');
    const simpleText = pdfText(simple.buffer);
    expect(simpleText).toContain('Revisión del motor\nSin fugas');
    expect(simpleText.split('\n')).toContain('Martes 15 de Diciembre, 2026');
    expect(simple.filename).toBe('orden-simple-42.pdf');
  });

  it('does not turn missing prices into zero or render private fields added to the input', async () => {
    data.order.total = null;
    data.order.subtotal = null;
    data.order.items[0]!.unitPrice = null;
    data.order.items[0]!.amount = null;
    Object.assign(data.order, { notes: 'PRIVADO', totalCost: 'SECRETO', grossProfit: 'UTILIDAD' });
    const text = pdfText((await service.generate(user, 'order-a', 'monetary')).buffer);
    expect(text).toContain('Sin precio');
    expect(text).toContain('Total pendiente de cotización');
    expect(text).not.toMatch(/\$0\.00|PRIVADO|SECRETO|UTILIDAD|entrega/);
  });

  it.each(['simple', 'monetary'] as const)(
    'paginates long %s descriptions, repeats headings and keeps the last text',
    async (mode) => {
      data.order.mode = mode;
      const long = 'Revisión completa del sistema. '.repeat(400) + 'FIN DEL TRABAJO';
      if (mode === 'simple') {
        data.order.items = [];
        data.order.workPerformed = long;
        delete data.order.total;
        delete data.order.subtotal;
      } else data.order.items[0]!.description = long;
      const { buffer } = await service.generate(user, 'order-a', mode);
      const text = pdfText(buffer);
      const pages = buffer.toString('latin1').match(/\/Type \/Page\b/g)!.length;
      expect(pages).toBeGreaterThan(1);
      expect(text).toContain('FIN DEL TRABAJO');
      expect(text.match(/Revisión/g)).toHaveLength(400);
      expect(text.match(/Taller del Pacífico/g)).toHaveLength(pages);
      for (let page = 1; page <= pages; page++)
        expect(text).toContain(`Página ${page} de ${pages}`);
      if (mode === 'monetary') expect(text.match(/Precio unit\./g)!.length).toBeGreaterThan(1);
    },
  );

  it('tolerates damaged logos and produces a safe filename without external folio input', async () => {
    data.workshop.logo = Buffer.from('broken logo');
    data.order.folio = '../../42\r\n"';
    data.order.externalFolio = 'external/path';
    const result = await service.generate(user, 'order-a', 'monetary');
    expect(result.filename).toBe('orden-servicio-42.pdf');
    expect(pdfText(result.buffer)).toContain('Cambio de aceite');
  });

  it('embeds the workshop PNG without loading another tenant resource', async () => {
    data.workshop.logo = await sharp({
      create: { width: 240, height: 100, channels: 3, background: '#216149' },
    })
      .png()
      .toBuffer();
    const { buffer } = await service.generate(user, 'order-a', 'monetary');
    const document = buffer.toString('latin1');
    expect(document).toContain('/Subtype /Image');
    expect(document).toContain('/Width 240');
    expect(document).toContain('/Height 100');
    expect(read).not.toHaveBeenCalled();
  });

  it('propagates authorization failures without rendering a document', async () => {
    getOne.mockRejectedValueOnce(new ForbiddenException());
    const render = jest.spyOn(pdf, 'render');
    await expect(service.generate(user, 'order-a', 'simple')).rejects.toThrow(ForbiddenException);
    expect(render).not.toHaveBeenCalled();
    render.mockRestore();
  });
});
