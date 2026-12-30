import { AdminOrderObservationDto } from './order-observation.dto';
import { CollaboratorResponseDto } from '../../collaborators/dto/collaborator.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  IsUUID,
  Length,
  Max,
  Min,
  NotContains,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { CreateOrderReminderDto } from '../../order-reminders/dto/order-reminder.dto';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const nullablePrice = ({ value }: { value: unknown }): unknown =>
  value === '' || value === null ? null : value;

const optionalNormalizedString = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;
  const normalized = value.trim().replace(/\s+/g, ' ');
  return normalized || null;
};

const booleanQuery = ({ value }: { value: unknown }): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export enum OrderStatus {
  InProgress = 'in_progress',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum OrderBillingStatus {
  NotInvoiced = 'not_invoiced',
  Draft = 'draft',
  Issued = 'issued',
  Cancelled = 'cancelled',
  Discarded = 'discarded',
}

export enum OrderItemKind {
  Product = 'product',
  Service = 'service',
}

export class OrderItemInputDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Renglón existente al editar una orden' })
  @IsOptional()
  @IsUUID('4')
  itemId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Concepto del catálogo; ausente para captura libre',
  })
  @IsOptional()
  @IsUUID('4')
  productServiceId?: string | null;

  @ApiPropertyOptional({
    enum: OrderItemKind,
    default: OrderItemKind.Service,
    description: 'Tipo del concepto libre; los conceptos de catálogo copian su propio tipo',
  })
  @IsOptional()
  @IsEnum(OrderItemKind)
  kind?: OrderItemKind;

  @ApiPropertyOptional({
    description:
      'Indica si el concepto se cobra al cliente. Por defecto es true para servicios y false para productos.',
  })
  @IsOptional()
  @IsBoolean()
  affectsOrderTotal?: boolean;

  @ApiProperty({ example: 'Cambio de balatas delanteras' })
  @ValidateIf(
    (input: OrderItemInputDto) => !input.productServiceId || input.description !== undefined,
  )
  @Transform(trimString)
  @IsString()
  @Length(1, 300)
  description?: string;

  @ApiProperty({ example: 1, minimum: 0.001, maximum: 999999999.999 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3, allowInfinity: false, allowNaN: false })
  @Min(0.001)
  @Max(999999999.999)
  quantity!: number;

  @ApiPropertyOptional({
    example: 1200,
    nullable: true,
    minimum: 0,
    description:
      'Precio de venta. Es obligatorio cuando el concepto nuevo afecta el total; puede omitirse para insumos. Un concepto cobrable de catálogo usa su precio vigente cuando se omite. Puede ser cero.',
  })
  @Transform(nullablePrice)
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2, allowInfinity: false, allowNaN: false })
  @Min(0)
  @Max(999999999999.99)
  unitPrice?: number | null;

  @ApiPropertyOptional({
    example: 800,
    nullable: true,
    minimum: 0,
    description: 'Costo manual opcional. null significa desconocido y cero es un costo confirmado.',
  })
  @Transform(nullablePrice)
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2, allowInfinity: false, allowNaN: false })
  @Min(0)
  @Max(999999999999.99)
  unitCost?: number | null;
}

export class ChangeOrderAssigneeDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Identificador del colaborador activo o null para quitar al responsable opcional.',
  })
  @ValidateIf((_object, value: unknown) => value !== null)
  @IsUUID('4')
  assigneeId!: string | null;
}

export class OrderIntakeDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'En una actualización, envía solo assigneeId para cambiar al responsable. Omitirlo conserva la asignación. null solicita quitarla.',
  })
  @IsOptional()
  @IsUUID('4')
  assigneeId?: string | null;

  @ApiPropertyOptional({
    example: 'ORD-EXCEL-2026-084',
    nullable: true,
    maxLength: 50,
    type: String,
    description:
      'Folio externo. Al editar, omitir conserva el valor. null o texto en blanco lo borra.',
  })
  @Transform(optionalNormalizedString)
  @IsOptional()
  @IsString()
  @NotContains('\u0000')
  @Length(1, 50)
  externalFolio?: string | null;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 2147483647,
    nullable: true,
    example: 82400,
    description: 'Kilometraje de entrada. Al editar, omitir conserva la lectura y null la borra.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  mileageKm?: number | null;
}

export class CreateOrderIntakeDto extends OrderIntakeDto {
  @ApiPropertyOptional({
    type: CreateOrderReminderDto,
    description: 'Recordatorio pendiente asociado al alta',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => CreateOrderReminderDto)
  reminder?: CreateOrderReminderDto;
}

export class CreateOrderDto extends CreateOrderIntakeDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  customerId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ type: OrderItemInputDto, isArray: true, minItems: 1, maxItems: 50 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class UpdateOrderDto extends OrderIntakeDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiPropertyOptional({ type: OrderItemInputDto, isArray: true, minItems: 1, maxItems: 50 })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items?: OrderItemInputDto[];
}

export class ChangeOrderStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}

export class ChangeOrderPaymentStatusDto {
  @ApiProperty({
    example: true,
    description: 'Indica si la orden monetaria está completamente pagada',
  })
  @IsBoolean()
  isPaid!: boolean;
}

export class CreateOrderNoteDto {
  @ApiProperty({ maxLength: 2000 })
  @Transform(trimString)
  @IsString()
  @Length(1, 2000)
  body!: string;
}

export class OrderQueryDto {
  @ApiPropertyOptional({ description: 'UUID del responsable o unassigned para órdenes sin asignar' })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== 'unassigned')
  @IsUUID('4')
  assigneeId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({
    default: '',
    maxLength: 100,
    description:
      'Search ausente, vacío o solo espacios consulta sin filtro de texto. Admite búsquedas desde tres caracteres, hasta 100, con coincidencia parcial literal por folio, cliente, placa, serie, marca o modelo. La serie participa con fragmentos de 1 a 17 caracteres. Los teléfonos se comparan sin formato desde cuatro dígitos.',
  })
  @IsOptional()
  @IsString()
  @Length(0, 100)
  @NotContains('\u0000', { message: 'La búsqueda contiene un carácter no admitido' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(/^$|^[\s\S]{3,}$/u, { message: 'Escribe al menos 3 caracteres para buscar' })
  search = '';

  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @ApiPropertyOptional({ description: 'Filtrar órdenes pagadas o pendientes' })
  @Transform(booleanQuery)
  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @ApiPropertyOptional({
    description:
      'Filtrar órdenes terminadas que no tienen un borrador ni una simulación emitida activos',
  })
  @Transform(booleanQuery)
  @IsOptional()
  @IsBoolean()
  pendingInvoicing?: boolean;
}

export class OrderItemCostLayerResponseDto {
  @ApiProperty({ format: 'uuid' }) lotId!: string;
  @ApiProperty({ description: 'Cantidad consumida entregada como texto' }) quantity!: string;
  @ApiProperty({ description: 'Costo unitario del lote entregado como texto' })
  unitCost!: string;
  @ApiProperty({ description: 'Costo consumido del lote entregado como texto' })
  costAmount!: string;
}

export class OrderItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid', nullable: true, type: String })
  productServiceId!: string | null;
  @ApiProperty({ enum: OrderItemKind }) kind!: OrderItemKind;
  @ApiProperty({ description: 'Indica si el concepto forma parte del total por cobrar' })
  affectsOrderTotal!: boolean;
  @ApiProperty() position!: number;
  @ApiProperty() description!: string;
  @ApiProperty() unitName!: string;
  @ApiProperty() unitSymbol!: string;
  @ApiProperty({ description: 'Decimal entregado como texto' }) quantity!: string;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Precio unitario; puede ser null cuando el concepto no se cobra',
  })
  unitPrice!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Importe que aporta al total; es 0.00 cuando affectsOrderTotal es false',
  })
  amount!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Costo unitario: null significa desconocido y 0.00 costo confirmado en cero',
  })
  unitCost!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Costo directo del concepto, independientemente de si se cobra al cliente',
  })
  costAmount!: string | null;
  @ApiProperty() tracksInventory!: boolean;
  @ApiProperty({ type: OrderItemCostLayerResponseDto, isArray: true })
  costLayers!: OrderItemCostLayerResponseDto[];
}

export class OrderNoteResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() body!: string;
  @ApiProperty({ format: 'uuid' }) createdByUserId!: string;
  @ApiProperty() createdByName!: string;
  @ApiProperty() createdAt!: Date;
}

export class OrderStatusHistoryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: OrderStatus, nullable: true }) previousStatus!: OrderStatus | null;
  @ApiProperty({ enum: OrderStatus }) newStatus!: OrderStatus;
  @ApiProperty({ format: 'uuid' }) changedByUserId!: string;
  @ApiProperty() changedByName!: string;
  @ApiProperty() changedAt!: Date;
}

export class OrderCustomerResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['person', 'company'] }) type!: 'person' | 'company';
  @ApiProperty() displayName!: string;
  @ApiProperty({ type: String, nullable: true, example: '6671043281' }) phone!: string | null;
}

export class OrderVehicleResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() brandName!: string;
  @ApiProperty() modelName!: string;
  @ApiProperty() year!: number;
  @ApiProperty() color!: string;
  @ApiProperty({ nullable: true, type: String }) numeroSerie!: string | null;
  @ApiProperty({ nullable: true, type: String }) licensePlate!: string | null;
}

export class OrderSummaryResponseDto {
  @ApiProperty({ type: CollaboratorResponseDto, nullable: true })
  assignee!: CollaboratorResponseDto | null;
  @ApiProperty({ enum: ['monetary'], example: 'monetary' }) mode!: 'monetary';
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ description: 'Folio automático por compañía; bigint entregado como texto' })
  folio!: string;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Folio capturado desde Excel u otro sistema externo',
  })
  externalFolio!: string | null;
  @ApiProperty({ type: 'integer', minimum: 0, maximum: 2147483647, nullable: true })
  mileageKm!: number | null;
  @ApiProperty({ enum: OrderStatus }) status!: OrderStatus;
  @ApiProperty({ type: OrderCustomerResponseDto }) customer!: OrderCustomerResponseDto;
  @ApiProperty({ type: OrderVehicleResponseDto }) vehicle!: OrderVehicleResponseDto;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Suma de los conceptos que afectan el total de la orden',
  })
  subtotal!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Importe por cobrar formado únicamente por conceptos cobrables',
  })
  total!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Suma de todos los costos directos conocidos, cobrables o no cobrables',
  })
  totalCost!: string | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Total cobrable menos costo directo; null cuando algún costo es desconocido',
  })
  grossProfit!: string | null;
  @ApiProperty({ nullable: true, type: Date }) inventoryAppliedAt!: Date | null;
  @ApiProperty({ description: 'Indica si existe un concepto cobrable sin precio' })
  hasUnpricedItems!: boolean;
  @ApiProperty({ description: 'Indica si existe un producto o servicio con costo desconocido' })
  hasUnknownCosts!: boolean;
  @ApiProperty({
    description: 'Indica si los conceptos cobrables tienen precio y todos los costos son conocidos',
  })
  isFinanciallyComplete!: boolean;
  @ApiPropertyOptional({
    enum: OrderBillingStatus,
    description:
      'Información documental disponible con acceso de consulta a facturación',
  })
  billingStatus?: OrderBillingStatus;
  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    type: String,
    description: 'Simulación activa; es null cuando no existe o la última fue cancelada',
  })
  activeInvoiceId?: string | null;
  @ApiPropertyOptional({ nullable: true, type: String }) invoiceSeries?: string | null;
  @ApiPropertyOptional({ nullable: true, type: Number }) invoiceFolio?: number | null;
  @ApiPropertyOptional({ nullable: true, type: Date }) invoiceIssuedAt?: Date | null;
  @ApiPropertyOptional({ nullable: true, enum: ['PUE', 'PPD'] })
  paymentMethodCode?: 'PUE' | 'PPD' | null;
  @ApiProperty() isPaid!: boolean;
  @ApiProperty({
    nullable: true,
    type: Date,
    description: 'Fecha en que la orden fue marcada como pagada; null mientras esté pendiente',
  })
  paidAt!: Date | null;
  @ApiProperty() openedAt!: Date;
  @ApiProperty({ nullable: true, type: Date }) closedAt!: Date | null;
  @ApiProperty({ format: 'uuid' }) createdByUserId!: string;
  @ApiProperty({ format: 'uuid' }) updatedByUserId!: string;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}

export class OrderResponseDto extends OrderSummaryResponseDto {
  @ApiPropertyOptional({ example: '10:35', description: 'Hora local de consulta del detalle.' })
  workshopTime?: string;
  @ApiPropertyOptional({ type: [AdminOrderObservationDto] })
  observations?: AdminOrderObservationDto[];
  @ApiProperty({ type: OrderItemResponseDto, isArray: true }) items!: OrderItemResponseDto[];
  @ApiProperty({ type: OrderNoteResponseDto, isArray: true }) notes!: OrderNoteResponseDto[];
  @ApiProperty({ type: OrderStatusHistoryResponseDto, isArray: true })
  statusHistory!: OrderStatusHistoryResponseDto[];
}

export class OrderListItemResponseDto extends OrderSummaryResponseDto {
  @ApiPropertyOptional({ description: 'El responsable actual registró observaciones en esta orden.' })
  assigneeHasObservations?: boolean;
  @ApiPropertyOptional({ description: 'Total de observaciones de todos los colaboradores.' })
  observationCount?: number;
  @ApiProperty() itemCount!: number;
}

export class PaginatedOrdersResponseDto {
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() totalItems!: number;
  @ApiProperty() totalPages!: number;
  @ApiProperty() hasNextPage!: boolean;
  @ApiProperty({ type: OrderListItemResponseDto, isArray: true })
  items!: OrderListItemResponseDto[];
}
