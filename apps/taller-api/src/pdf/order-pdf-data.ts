import {
  OrderCustomerResponseDto,
  OrderStatus,
  OrderVehicleResponseDto,
} from '../tenant/orders/dto/order.dto';
import { PdfWorkshop } from './pdf-workshop';

export type OrderPdfMode = 'simple' | 'monetary';

export interface OrderPdfItem {
  description: string;
  kind: 'product' | 'service';
  quantity?: string;
  unitName?: string;
  unitSymbol?: string;
  affectsOrderTotal?: boolean;
  unitPrice?: string | null;
  amount?: string | null;
}

export interface OrderPdfData {
  workshop: PdfWorkshop;
  order: {
    id: string;
    mode: OrderPdfMode;
    folio: string;
    externalFolio: string | null;
    mileageKm: number | null;
    openedAt: Date;
    status: OrderStatus | null;
    customer: OrderCustomerResponseDto | null;
    vehicle: OrderVehicleResponseDto;
    workPerformed: string;
    items: OrderPdfItem[];
    subtotal?: string | null;
    total?: string | null;
  };
}
