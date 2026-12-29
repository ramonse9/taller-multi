import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Length,
  IsBoolean,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  OrderAssignmentOverrides,
  OrderAssignmentSettings,
  SUBSCRIPTION_FEATURES,
  SUBSCRIPTION_PLAN_CODES,
  SUBSCRIPTION_STATUSES,
  SubscriptionFeature,
  SubscriptionPlanCode,
  SubscriptionStatus,
  WorkerLocationSettings,
} from '../subscription.types';

export class OrderAssignmentSettingsDto implements OrderAssignmentSettings {
  @ApiProperty() enabled!: boolean;
  @ApiProperty() assigneeRequired!: boolean;
  @ApiProperty() workerAccessEnabled!: boolean;
}

export class OrderAssignmentOverridesDto implements OrderAssignmentOverrides {
  @ApiProperty({ type: Boolean, nullable: true })
  @IsBoolean()
  enabled!: boolean | null;

  @ApiProperty({ type: Boolean, nullable: true })
  @IsBoolean()
  assigneeRequired!: boolean | null;

  @ApiProperty({ type: Boolean, nullable: true })
  @IsBoolean()
  workerAccessEnabled!: boolean | null;
}

export class ChangeOrderAssignmentOverridesDto extends PartialType(OrderAssignmentOverridesDto) {}

export class ChangeWorkerLocationDto {
  @ApiPropertyOptional()
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ minimum: -90, maximum: 90 })
  @ValidateIf((o: ChangeWorkerLocationDto) => o.latitude !== undefined || o.longitude !== undefined)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ minimum: -180, maximum: 180 })
  @ValidateIf((o: ChangeWorkerLocationDto) => o.latitude !== undefined || o.longitude !== undefined)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}

export class WorkerLocationResponseDto {
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ type: Number, nullable: true, minimum: -90, maximum: 90 })
  latitude!: number | null;
  @ApiProperty({ type: Number, nullable: true, minimum: -180, maximum: 180 })
  longitude!: number | null;
}

export class SubscriptionPlanResponseDto {
  @ApiProperty({
    description: 'Valores predeterminados del paquete para la asignación de órdenes.',
  })
  orderAssignment!: OrderAssignmentSettingsDto;
  @ApiProperty({ enum: SUBSCRIPTION_PLAN_CODES }) code!: SubscriptionPlanCode;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() sortOrder!: number;
  @ApiProperty({ enum: SUBSCRIPTION_FEATURES, isArray: true })
  features!: SubscriptionFeature[];
  @ApiProperty({
    enum: SUBSCRIPTION_FEATURES,
    isArray: true,
    description: 'Capacidades de solo lectura incluidas en el plan',
  })
  readOnlyFeatures!: SubscriptionFeature[];
  @ApiProperty({ example: { max_users: 3, max_branches: 1, max_monthly_invoices: 0 } })
  limits!: Record<string, number | null>;
}

export class SubscriptionResponseDto {
  @ApiPropertyOptional({ description: 'Solo en la sesión del colaborador.' })
  workerLocationRequired?: boolean;
  @ApiProperty({ description: 'Configuración efectiva de asignación de órdenes de la compañía.' })
  orderAssignment!: OrderAssignmentSettingsDto;
  @ApiProperty({
    description:
      'Preferencia de seguimiento operativo para Historial; no cambia el comportamiento de planes monetarios.',
  })
  historyTrackOperationalStatus!: boolean;
  @ApiProperty({
    description:
      'Preferencia de seguimiento de pago para Historial; no cambia el comportamiento de planes monetarios.',
  })
  historyTrackPayment!: boolean;
  @ApiProperty() companyId!: string;
  @ApiProperty({ enum: SUBSCRIPTION_PLAN_CODES }) planCode!: SubscriptionPlanCode;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: SUBSCRIPTION_STATUSES }) status!: SubscriptionStatus;
  @ApiProperty() usable!: boolean;
  @ApiProperty({ enum: SUBSCRIPTION_FEATURES, isArray: true })
  features!: SubscriptionFeature[];
  @ApiProperty({
    enum: SUBSCRIPTION_FEATURES,
    isArray: true,
    description:
      'Capacidades de solo lectura incluidas en el plan o conservadas por el historial de suscripción',
  })
  readOnlyFeatures!: SubscriptionFeature[];
  @ApiProperty({ example: { max_users: 3, max_branches: 1, max_monthly_invoices: 0 } })
  limits!: Record<string, number | null>;
}

export class CompanySubscriptionResponseDto extends SubscriptionResponseDto {
  @ApiProperty({ type: WorkerLocationResponseDto })
  workerLocation!: WorkerLocationSettings;
  @ApiProperty({ description: 'Cada valor nulo hereda la opción del paquete.' })
  orderAssignmentOverrides!: OrderAssignmentOverridesDto;
  @ApiProperty() companyName!: string;
  @ApiProperty() companyLoginCode!: string;
}

export class ChangeSubscriptionDto {
  @ApiPropertyOptional({
    type: ChangeWorkerLocationDto,
    description:
      'Envía latitud y longitud juntas. Omitirlas conserva el punto guardado, incluso al desactivar la restricción. Activarla requiere acceso de colaboradores y un punto válido.',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => ChangeWorkerLocationDto)
  workerLocation?: ChangeWorkerLocationDto;

  @ApiPropertyOptional({
    type: ChangeOrderAssignmentOverridesDto,
    description:
      'Omitir una opción conserva su ajuste. Enviar null en una opción recupera el valor del paquete.',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => ChangeOrderAssignmentOverridesDto)
  orderAssignmentOverrides?: ChangeOrderAssignmentOverridesDto;

  @ApiPropertyOptional({
    description: 'Solo para planCode history. Omitir conserva el valor actual.',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsBoolean()
  historyTrackOperationalStatus?: boolean;

  @ApiPropertyOptional({
    description: 'Solo para planCode history. Omitir conserva el valor actual.',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsBoolean()
  historyTrackPayment?: boolean;

  @ApiProperty({ enum: SUBSCRIPTION_PLAN_CODES })
  @IsIn(SUBSCRIPTION_PLAN_CODES)
  planCode!: SubscriptionPlanCode;

  @ApiProperty({ enum: SUBSCRIPTION_STATUSES })
  @IsIn(SUBSCRIPTION_STATUSES)
  status!: SubscriptionStatus;

  @ApiPropertyOptional({ example: 'Cambio solicitado por la compañía' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 300)
  reason?: string;
}
