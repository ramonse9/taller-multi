import { PdfService } from './pdf.service';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { OrderStatus } from '../tenant/orders/dto/order.dto';
import { renderVehicleHistoryPdf } from './vehicle-history-pdf.template';
import { VehicleHistoryPdfData } from './vehicle-history-pdf-data';
import { pdfText } from '../../test/helpers/pdf-text';

describe('Vehicle history PDF', () => {
  const pdf = new PdfService({} as TenantSessionService, {} as CompanyLogoService);
  const fixture = (): VehicleHistoryPdfData => ({
    workshop: {
      name: 'Taller',
      contactAddress: null,
      contactPhone: null,
      contactEmail: null,
      logoSize: 'medium',
      logo: Buffer.from('invalid'),
    },
    vehicle: {
      id: 'v',
      brandName: 'Toyota',
      modelName: 'Corolla',
      year: 2020,
      color: 'Azul',
      numeroSerie: null,
      licensePlate: null,
    },
    showOperationalStatus: true,
    totalOrders: 1,
    orders: [
      {
        id: 'o',
        mode: 'monetary',
        folio: '1',
        externalFolio: 'EXT-1',
        mileageKm: null,
        openedAt: '2026-01-01T00:00:00Z',
        status: null,
        workPerformed: 'Trabajo realizado',
      },
    ],
  });
  const render = (data: VehicleHistoryPdfData) =>
    pdf.render(data.workshop, (l) => renderVehicleHistoryPdf(l, data));
  it('handles empty histories and missing logos', async () => {
    const data = fixture();
    data.orders = [];
    data.totalOrders = 0;
    data.workshop.logo = null;
    expect(pdfText(await render(data))).toContain('no tiene órdenes registradas');
  });
  it('repeats headers and preserves long descriptions across pages without personal or monetary fields', async () => {
    const data = fixture();
    data.orders[0]!.workPerformed = 'Revisión completa. '.repeat(900) + 'FIN DEL TRABAJO';
    data.orders[0]!.total = '999.00';
    const buffer = await render(data);
    const text = pdfText(buffer);
    expect(text).toContain('FIN DEL TRABAJO');
    expect(text.match(/Revisión/g)).toHaveLength(900);
    expect(text.match(/Folios/g)!.length).toBeGreaterThan(1);
    expect(text).not.toMatch(/999|Importe|acumulado/);
    expect(buffer.toString('latin1')).toContain('/MediaBox [0 0 612 792]');
  });
  it('sums cents exactly and distinguishes unknown amounts from zero', async () => {
    const data = fixture();
    data.customer = { id: 'c', type: 'person', displayName: 'Cliente', phone: null };
    data.orders = ['0.10', '0.20', null].map((total) => ({ ...data.orders[0]!, total }));
    data.totalOrders = 3;
    const text = pdfText(await render(data));
    expect(text).toContain('Acumulado de importes conocidos: $0.30');
    expect(text).toContain('Sin cotizar');
    expect(text).not.toContain('Total acumulado:');
  });
  it.each([true, false])(
    'renders the state column only when tracking is enabled (%s)',
    async (enabled) => {
      const data = fixture();
      data.showOperationalStatus = enabled;
      data.orders.push({ ...data.orders[0]!, id: 'o2', folio: '2', status: OrderStatus.Completed });
      data.totalOrders = 2;
      const text = pdfText(await render(data));
      expect(text).toContain('Trabajo realizado');
      for (const label of ['Estado', 'Terminada', 'Sin seguimiento']) {
        if (enabled) expect(text).toContain(label);
        else expect(text).not.toContain(label);
      }
    },
  );
});
