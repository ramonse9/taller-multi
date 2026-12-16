import { OrderStatus } from '../tenant/orders/dto/order.dto';
import { OrderPdfData } from './order-pdf-data';
import { PdfLayout } from './pdf-layout';

const STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.InProgress]: 'En proceso',
  [OrderStatus.Completed]: 'Terminada',
  [OrderStatus.Cancelled]: 'Cancelada',
};

const OPENING_DATE = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatOpeningDate(date: Date): string {
  const parts = OPENING_DATE.formatToParts(date);
  const value = (type: 'weekday' | 'day' | 'month' | 'year') =>
    parts.find((part) => part.type === type)!.value;
  const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
  return `${capitalize(value('weekday'))} ${value('day')} de ${capitalize(value('month'))}, ${value('year')}`;
}

export function renderOrderPdf(layout: PdfLayout, { order }: OrderPdfData): void {
  const field = (label: string, value: string | number | null | undefined) => {
    if (value !== null && value !== undefined && String(value).trim()) {
      layout.text(`${label}: ${value}`);
    }
  };
  layout.section('Orden de servicio');
  field('Folio interno', order.folio);
  field('Folio externo', order.externalFolio);
  layout.text(formatOpeningDate(new Date(order.openedAt)));
  if (order.status) field('Estado', STATUS_LABELS[order.status]);

  if (order.customer) {
    layout.section('Cliente');
    field('Nombre', order.customer.displayName);
    field('Teléfono', order.customer.phone);
  }
  layout.section('Vehículo');
  const vehicle = order.vehicle;
  layout.text(`${vehicle.brandName} ${vehicle.modelName} · ${vehicle.year}`);
  field('Color', vehicle.color);
  field('Placas', vehicle.licensePlate);
  field('Número de serie', vehicle.numeroSerie);
  if (order.mileageKm !== null) {
    field('Kilometraje', `${order.mileageKm.toLocaleString('es-MX')} km`);
  }

  if (order.items.length) {
    layout.section('Productos y servicios');
    // Only the authorized projection includes totals. Never infer access from the mode.
    const monetary = order.total !== undefined;
    const price = (value: string | null | undefined) =>
      value == null ? 'Sin precio' : layout.money(value);
    layout.table(
      monetary ? ['Descripción', 'Cantidad', 'Precio unit.', 'Importe'] : ['Tipo', 'Descripción'],
      order.items.map((item) => {
        const kind = item.kind === 'product' ? 'Producto' : 'Servicio';
        if (!monetary) return [kind, item.description];
        const unit = item.unitSymbol || item.unitName;
        return [
          `${kind}\n${item.description}`,
          [item.quantity == null ? '' : Number(item.quantity).toLocaleString('es-MX'), unit]
            .filter(Boolean)
            .join(' '),
          item.affectsOrderTotal === false ? 'No cobrable' : price(item.unitPrice),
          item.affectsOrderTotal === false ? 'No cobrable' : price(item.amount),
        ];
      }),
      monetary ? [282, 66, 90, 90] : [90, 438],
    );
  } else if (order.workPerformed.trim()) {
    layout.section('Trabajo realizado');
    layout.text(order.workPerformed);
  }
  if (order.total !== undefined) {
    layout.section('Resumen de importes (MXN)');
    if (order.subtotal != null) field('Subtotal', layout.money(order.subtotal));
    if (order.total !== null) field('Total', layout.money(order.total));
    else layout.text('Total pendiente de cotización');
  }
}
