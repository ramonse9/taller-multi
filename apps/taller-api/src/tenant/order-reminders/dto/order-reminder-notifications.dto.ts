import { ApiProperty } from '@nestjs/swagger';
import { OrderReminderMode } from '../order-reminder.model';

export class ReminderNotificationOrderDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: OrderReminderMode }) mode!: OrderReminderMode;
  @ApiProperty() folio!: string;
  @ApiProperty({ type: String, nullable: true }) externalFolio!: string | null;
}

export class ReminderNotificationCustomerDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() displayName!: string;
}

export class ReminderNotificationVehicleDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() brandName!: string;
  @ApiProperty() modelName!: string;
  @ApiProperty() year!: number;
  @ApiProperty({ type: String, nullable: true }) licensePlate!: string | null;
}

export class ReminderNotificationDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() message!: string;
  @ApiProperty({ type: String, format: 'date' }) dueOn!: string;
  @ApiProperty({ type: ReminderNotificationOrderDto }) order!: ReminderNotificationOrderDto;
  @ApiProperty({ type: ReminderNotificationCustomerDto })
  customer!: ReminderNotificationCustomerDto;
  @ApiProperty({ type: ReminderNotificationVehicleDto }) vehicle!: ReminderNotificationVehicleDto;
}

export class OrderReminderNotificationsDto {
  @ApiProperty({ type: String, format: 'date', description: 'Fecha local del taller' })
  localDate!: string;

  @ApiProperty({ description: 'Total de recordatorios pendientes de hoy y vencidos' })
  dueCount!: number;

  @ApiProperty({ type: [ReminderNotificationDto] }) today!: ReminderNotificationDto[];
  @ApiProperty({ type: [ReminderNotificationDto] }) overdue!: ReminderNotificationDto[];
  @ApiProperty({ type: [ReminderNotificationDto] }) upcoming!: ReminderNotificationDto[];
}
