import { OrderObservationDto } from './order-observation.dto';
import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { OrderItemKind, OrderQueryDto, OrderStatus } from './order.dto';

export class WorkerOrderQueryDto extends PickType(OrderQueryDto, [
  'page',
  'limit',
  'search',
] as const) {
  @ApiPropertyOptional({
    description: 'Buscar por folio, placa, marca, modelo o año entre las órdenes asignadas.',
    maxLength: 100,
  })
  override search = '';
}

export class WorkerOrderSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() folio!: string;
  @ApiProperty() vehicle!: string;
  @ApiProperty({ type: String, nullable: true }) licensePlate!: string | null;
  @ApiProperty({ type: String, nullable: true }) numeroSerie!: string | null;
}

export class WorkerOrderListItemDto extends WorkerOrderSummaryDto {
  @ApiProperty({ description: 'El colaborador actual ya registró observaciones en esta orden.' })
  hasOwnObservations!: boolean;
  @ApiProperty() observationCount!: number;
}

export class WorkerObservationItemDto extends OrderObservationDto {
  @ApiProperty({ description: 'Grupo de autor local a esta consulta.' }) authorGroup!: string;
  @ApiProperty() isCurrent!: boolean;
}

export class WorkerObservationSummaryDto {
  @ApiProperty({ type: [WorkerObservationItemDto] }) observations!: WorkerObservationItemDto[];
}

export class WorkerOrderPageDto {
  @ApiProperty({ type: [WorkerOrderListItemDto] }) items!: WorkerOrderListItemDto[];
  @ApiProperty() hasNextPage!: boolean;
}

export class WorkerOrderItemDto {
  @ApiProperty({ enum: OrderItemKind }) kind!: OrderItemKind;
  @ApiProperty() description!: string;
  @ApiProperty() quantity!: string;
  @ApiProperty() unitSymbol!: string;
}

export class WorkerOrderDetailDto extends WorkerOrderSummaryDto {
  @ApiProperty({ description: 'Permite agregar observaciones, incluso si el estatus está oculto.' })
  canAddObservations!: boolean;
  @ApiProperty({ type: [OrderObservationDto] }) observations!: OrderObservationDto[];
  @ApiProperty({ enum: ['simple', 'monetary'], description: 'Modalidad original de la orden.' })
  mode!: 'simple' | 'monetary';
  @ApiProperty({ type: String, nullable: true }) externalFolio!: string | null;
  @ApiProperty() openedAt!: Date;
  @ApiProperty({ enum: OrderStatus, nullable: true }) status!: OrderStatus | null;
  @ApiProperty() color!: string;
  @ApiProperty({ type: Number, nullable: true }) mileageKm!: number | null;
  @ApiPropertyOptional({ description: 'Trabajo de Historial o corrección operativa del servicio.' })
  workPerformed?: string;
  @ApiPropertyOptional({ type: [WorkerOrderItemDto] }) items?: WorkerOrderItemDto[];
}
