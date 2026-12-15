import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsString, Length, Matches, NotContains } from 'class-validator';
import { ORDER_REMINDER_TIMINGS, OrderReminderTiming } from '../order-reminder-calendar';
import { OrderReminder, OrderReminderMode, OrderReminderStatus } from '../order-reminder.model';

export class CreateOrderReminderDto {
  @ApiProperty({ minLength: 1, maxLength: 200, example: 'Revisar desgaste de balatas' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  @NotContains('\u0000')
  message!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-28' })
  @IsDateString({ strict: true })
  @Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/)
  dueOn!: string;
}

export class UpdateOrderReminderDto extends PartialType(CreateOrderReminderDto, {
  skipNullProperties: false,
}) {}

const RESOLUTION_STATUSES = [OrderReminderStatus.Attended, OrderReminderStatus.Cancelled] as const;

export class ResolveOrderReminderDto {
  @ApiProperty({ enum: RESOLUTION_STATUSES })
  @IsIn(RESOLUTION_STATUSES)
  status!: (typeof RESOLUTION_STATUSES)[number];
}

export class OrderReminderResponseDto implements OrderReminder {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) orderId!: string;
  @ApiProperty({ enum: OrderReminderMode }) orderMode!: OrderReminderMode;
  @ApiProperty() message!: string;
  @ApiProperty({ type: String, format: 'date' }) dueOn!: string;
  @ApiProperty({ enum: OrderReminderStatus }) status!: OrderReminderStatus;
  @ApiProperty({ enum: ORDER_REMINDER_TIMINGS, nullable: true })
  timing!: OrderReminderTiming | null;
  @ApiProperty({ type: Date }) createdAt!: Date;
  @ApiProperty({ type: Date }) updatedAt!: Date;
}
