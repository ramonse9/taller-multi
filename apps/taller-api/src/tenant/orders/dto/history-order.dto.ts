import { AdminOrderObservationDto, OrderObservationDto } from './order-observation.dto';
import { CollaboratorResponseDto } from '../../collaborators/dto/collaborator.dto';
import { ApiProperty, ApiPropertyOptional, OmitType, PartialType, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, IsUUID, Matches, NotContains, ValidateIf } from 'class-validator';
import {
  OrderCustomerResponseDto,
  OrderQueryDto,
  CreateOrderIntakeDto,
  OrderStatus,
  OrderVehicleResponseDto,
  PaginatedOrdersResponseDto,
} from './order.dto';

export enum HistoryPaymentStatus {
  Pending = 'pending',
  Deposit = 'deposit',
  Paid = 'paid',
}

export class CreateHistoryOrderDto extends CreateOrderIntakeDto {
  @ApiProperty({ format: 'uuid', example: '4435b072-b994-47bb-9466-a24eff9c360f' })
  @IsUUID()
  customerId!: string;
  @ApiProperty({ format: 'uuid', example: '071a1750-2f85-4ee8-b2ec-09821ed1061f' })
  @IsUUID()
  vehicleId!: string;
  @ApiProperty({
    minLength: 1,
    maxLength: 4000,
    example: 'Se cambió la bomba de agua.\nSe revisaron las mangueras.',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @NotContains('\u0000')
  @Matches(/\S/u, { message: 'Escribe el trabajo realizado' })
  @Matches(/^[\s\S]{1,4000}$/u, {
    message: 'Trabajo realizado debe tener entre 1 y 4000 caracteres',
  })
  workPerformed!: string;
}

export class UpdateHistoryOrderDto extends PartialType(
  OmitType(CreateHistoryOrderDto, ['reminder'] as const),
  { skipNullProperties: false },
) {}

export class CorrectServiceVisitDto extends PartialType(
  PickType(CreateHistoryOrderDto, ['externalFolio', 'mileageKm', 'workPerformed'] as const),
  { skipNullProperties: false },
) {}

export class ChangeHistoryPaymentDto {
  @ApiProperty({
    enum: HistoryPaymentStatus,
    example: 'deposit',
    description: 'pending: Pendiente, deposit: Anticipo, paid: Pagado.',
  })
  @IsEnum(HistoryPaymentStatus)
  paymentStatus!: HistoryPaymentStatus;
}
export class HistoryOrderQueryDto extends PickType(OrderQueryDto, [
  'page',
  'limit',
  'search',
  'customerId',
  'assigneeId',
  'vehicleId',
  'status',
] as const) {
  @ApiPropertyOptional({
    default: '',
    maxLength: 100,
    description:
      'Search ausente, vacío o solo espacios consulta sin filtro de texto. Admite búsquedas desde tres caracteres, hasta 100, con coincidencia parcial literal por folio, cliente, placa, serie, marca o modelo. El historial mixto también admite el folio externo. La serie participa con fragmentos de 1 a 17 caracteres. Los teléfonos se comparan sin formato desde cuatro dígitos.',
  })
  override search = '';

  @ApiPropertyOptional({ enum: HistoryPaymentStatus })
  @IsEnum(HistoryPaymentStatus)
  @ValidateIf((_o, value: unknown) => value !== undefined)
  paymentStatus?: HistoryPaymentStatus;
}
export class HistoryPageQueryDto extends PickType(OrderQueryDto, ['page', 'limit'] as const) {}

export class HistoryTrackingDto {
  @ApiProperty() operationalStatusEnabled!: boolean;
  @ApiProperty() paymentEnabled!: boolean;
}
export class HistoryOrderActionsDto {
  @ApiProperty() edit!: boolean;
  @ApiProperty() changePayment!: boolean;
  @ApiProperty({ enum: OrderStatus, isArray: true }) allowedStatuses!: OrderStatus[];
}
export class HistoryOrderSummaryDto {
  @ApiPropertyOptional({ description: 'El responsable actual registró observaciones en esta orden.' })
  assigneeHasObservations?: boolean;
  @ApiPropertyOptional({ description: 'Total de observaciones de todos los colaboradores.' })
  observationCount?: number;
  @ApiProperty({ type: CollaboratorResponseDto, nullable: true })
  assignee!: CollaboratorResponseDto | null;
  @ApiProperty({ type: HistoryTrackingDto }) tracking!: HistoryTrackingDto;
  @ApiProperty({ type: HistoryOrderActionsDto }) actions!: HistoryOrderActionsDto;
  @ApiProperty({ enum: ['simple'], example: 'simple' }) mode!: 'simple';
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: '27' }) folio!: string;
  @ApiProperty({ type: String, nullable: true, maxLength: 50 }) externalFolio!: string | null;
  @ApiProperty({ type: 'integer', minimum: 0, maximum: 2147483647, nullable: true })
  mileageKm!: number | null;
  @ApiProperty({ type: OrderCustomerResponseDto }) customer!: OrderCustomerResponseDto;
  @ApiProperty({ type: OrderVehicleResponseDto }) vehicle!: OrderVehicleResponseDto;
  @ApiProperty({ example: 'Cambio de bomba de agua.' }) workPerformed!: string;
  @ApiProperty({
    enum: OrderStatus,
    nullable: true,
    description: 'null: Sin seguimiento; no representa En proceso.',
  })
  status!: OrderStatus | null;
  @ApiProperty({
    enum: HistoryPaymentStatus,
    nullable: true,
    description: 'null: Sin seguimiento; no representa deuda pendiente.',
  })
  paymentStatus!: HistoryPaymentStatus | null;
  @ApiProperty() openedAt!: Date;
  @ApiProperty({ type: Date, nullable: true }) closedAt!: Date | null;
  @ApiProperty() updatedAt!: Date;
  @ApiProperty({ format: 'uuid' }) createdByUserId!: string;
  @ApiProperty({ format: 'uuid' }) updatedByUserId!: string;
}
export class HistoryOrderEventDto {
  @ApiProperty({ enum: ['created', 'edited', 'status', 'payment'] }) eventType!:
    'created' | 'edited' | 'status' | 'payment';
  @ApiProperty({
    enum: OrderStatus,
    nullable: true,
    description: 'null: Sin seguimiento; no representa En proceso.',
  })
  status!: OrderStatus | null;
  @ApiProperty({ enum: HistoryPaymentStatus, nullable: true })
  paymentStatus!: HistoryPaymentStatus | null;
  @ApiProperty({ format: 'uuid' }) changedByUserId!: string;
  @ApiProperty() changedAt!: Date;
}
export class HistoryOrderDetailDto extends HistoryOrderSummaryDto {
  @ApiPropertyOptional({ example: '10:35', description: 'Hora local de consulta del detalle.' })
  workshopTime?: string;
  @ApiPropertyOptional({ type: [AdminOrderObservationDto] })
  observations?: AdminOrderObservationDto[];
  @ApiProperty({ type: [HistoryOrderEventDto] }) events!: HistoryOrderEventDto[];
}
export class PaginatedHistoryOrdersDto extends OmitType(PaginatedOrdersResponseDto, [
  'items',
] as const) {
  @ApiProperty({ type: [HistoryOrderSummaryDto] }) items!: HistoryOrderSummaryDto[];
}
export class VehicleServiceVisitDto extends PickType(HistoryOrderSummaryDto, [
  'id',
  'folio',
  'externalFolio',
  'assignee',
  'assigneeHasObservations',
  'observationCount',
  'mileageKm',
  'openedAt',
  'closedAt',
  'status',
  'customer',
  'vehicle',
  'workPerformed',
] as const) {
  @ApiPropertyOptional({ example: '10:35', description: 'Hora local de consulta del detalle.' })
  workshopTime?: string;
  @ApiPropertyOptional({
    type: [OrderObservationDto],
    description: 'Solo en el detalle administrativo.',
  })
  observations?: OrderObservationDto[];
  @ApiPropertyOptional({ type: HistoryTrackingDto, description: 'Solo órdenes simples.' })
  tracking?: HistoryTrackingDto;
  @ApiPropertyOptional({
    type: HistoryOrderActionsDto,
    description:
      'Acciones disponibles. En servicios anteriores de Historial solo se permite la corrección operativa.',
  })
  actions?: HistoryOrderActionsDto;
  @ApiProperty({
    enum: HistoryPaymentStatus,
    nullable: true,
    description: 'En Historial, el cobro de una orden monetaria anterior se oculta.',
  })
  paymentStatus!: HistoryPaymentStatus | null;
  @ApiProperty({
    enum: ['service_history'],
    example: 'service_history',
    description:
      'Proyección de consulta de ambas modalidades, sin conceptos estructurados ni importes.',
  })
  view!: 'service_history';
  @ApiProperty({ enum: ['simple', 'monetary'] }) mode!: 'simple' | 'monetary';
}
export class VehicleServiceHistoryDto extends OmitType(PaginatedOrdersResponseDto, [
  'items',
] as const) {
  @ApiProperty({ type: [VehicleServiceVisitDto] }) items!: VehicleServiceVisitDto[];
}
