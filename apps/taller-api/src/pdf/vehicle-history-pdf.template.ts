import { PdfLayout } from './pdf-layout';
import { VehicleHistoryPdfData } from './vehicle-history-pdf-data';

export function renderVehicleHistoryPdf(layout: PdfLayout, data: VehicleHistoryPdfData): void {
  const { vehicle, showOperationalStatus } = data;
  layout.section('Historial de órdenes del vehículo');
  layout.text(`${vehicle.brandName} ${vehicle.modelName} · ${vehicle.year}`);
  if (vehicle.color) layout.text(`Color: ${vehicle.color}`);
  if (vehicle.licensePlate) layout.text(`Placas: ${vehicle.licensePlate}`);
  if (vehicle.numeroSerie) layout.text(`Número de serie: ${vehicle.numeroSerie}`);
  layout.text(`Cantidad de órdenes: ${data.totalOrders}`);
  if (data.customer) {
    layout.section('Cliente');
    layout.text(data.customer.displayName);
    if (data.customer.phone) layout.text(`Teléfono: ${data.customer.phone}`);
  }
  if (!data.orders.length) {
    layout.text('Este vehículo no tiene órdenes registradas.');
    return;
  }
  const amounts = !!data.customer && data.orders.some((o) => o.total !== undefined);
  const statuses = { in_progress: 'En proceso', completed: 'Terminada', cancelled: 'Cancelada' };
  const date = new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeZone: 'UTC' });
  const statusWidth = showOperationalStatus ? (amounts ? 78 : 90) : 0;
  const amountWidth = amounts ? 90 : 0;
  const headers = ['Folios / Fecha UTC', 'Trabajo realizado'];
  const widths = [120, 408 - statusWidth - amountWidth];
  if (showOperationalStatus) {
    headers.push('Estado');
    widths.push(statusWidth);
  }
  if (amounts) {
    headers.push('Importe MXN');
    widths.push(amountWidth);
  }
  layout.section('Órdenes, de la más reciente a la más antigua');
  layout.table(
    headers,
    data.orders.map((order) => {
      const row = [
        `Interno: ${order.folio}${order.externalFolio ? `\nExterno: ${order.externalFolio}` : ''}\n${date.format(new Date(order.openedAt))}`,
        order.workPerformed,
      ];
      if (showOperationalStatus)
        row.push(order.status ? statuses[order.status] : 'Sin seguimiento');
      if (amounts)
        row.push(
          order.total === undefined
            ? 'Sin importe'
            : order.total === null
              ? 'Sin cotizar'
              : layout.money(order.total),
        );
      return row;
    }),
    widths,
  );
  if (amounts) {
    // Sum decimal cents exactly; simple and unpriced orders never become zero-valued sales.
    let cents = 0n;
    let known = 0;
    for (const order of data.orders) {
      if (order.total == null) continue;
      const [whole, fraction = ''] = order.total.split('.');
      cents += BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, '0'));
      known++;
    }
    layout.section('Resumen de importes (MXN)');
    if (known) {
      const amount = `${(cents / 100n).toLocaleString('es-MX')}.${(cents % 100n).toString().padStart(2, '0')}`;
      layout.text(
        `${known === data.orders.length ? 'Total acumulado' : 'Acumulado de importes conocidos'}: $${amount}`,
      );
    }
    if (known < data.orders.length)
      layout.text(
        `${data.orders.length - known} orden(es) sin importe o sin cotizar, excluidas del acumulado.`,
      );
  }
}
