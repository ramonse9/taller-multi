import { ApiProperty } from '@nestjs/swagger';
import {
  OrderCustomerResponseDto,
  OrderStatus,
  OrderVehicleResponseDto,
} from '../tenant/orders/dto/order.dto';
import { OrderPdfMode } from './order-pdf-data';
import { PdfWorkshop } from './pdf-workshop';

export interface VehicleHistoryPdfOrder {
  id: string;
  mode: OrderPdfMode;
  folio: string;
  externalFolio: string | null;
  mileageKm: number | null;
  /** ISO date serialized by PostgreSQL's JSON projection. */
  openedAt: string;
  status: OrderStatus | null;
  workPerformed: string;
  /** Present only for authorized monetary orders in a customer-filtered history. */
  total?: string | null;
}

export interface VehicleHistoryPdfData {
  workshop: PdfWorkshop;
  vehicle: OrderVehicleResponseDto;
  showOperationalStatus: boolean;
  /** Absent from the complete technical history. */
  customer?: OrderCustomerResponseDto;
  totalOrders: number;
  orders: VehicleHistoryPdfOrder[];
}

export class VehicleHistoryCustomerDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ minimum: 1 }) orderCount!: number;
}

export class VehicleHistoryCustomersDto {
  @ApiProperty({ format: 'uuid' }) vehicleId!: string;
  @ApiProperty({ minimum: 0 }) totalOrders!: number;
  @ApiProperty({ minimum: 0 }) customerCount!: number;
  @ApiProperty({ minimum: 0 }) ordersWithoutCustomer!: number;
  @ApiProperty({ type: [VehicleHistoryCustomerDto] }) customers!: VehicleHistoryCustomerDto[];
}
