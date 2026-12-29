import { CollaboratorResponseDto } from '../../collaborators/dto/collaborator.dto';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsObject,
  IsString,
  Matches,
  NotContains,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class OrderObservationInputDto {
  @ApiProperty({ example: 'Revisar las balatas traseras.', minLength: 1, maxLength: 500 })
  @Transform(trim)
  @IsString()
  @NotContains('\u0000')
  // Count Unicode code points like PostgreSQL char_length, including line breaks.
  @Matches(/^.{1,500}$/su, { message: 'La observación debe tener entre 1 y 500 caracteres.' })
  observation!: string;
}

export class CreateOrderObservationsDto {
  @ApiProperty({ type: [OrderObservationInputDto], minItems: 1, maxItems: 50 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => OrderObservationInputDto)
  items!: OrderObservationInputDto[];
}

export class OrderObservationDto {
  @ApiProperty() id!: string;
  @ApiProperty({ maxLength: 500 }) observation!: string;
  @ApiProperty() createdByName!: string;
  @ApiProperty() createdAt!: Date;
}

export class AdminOrderObservationDto extends OrderObservationDto {
  @ApiProperty({ format: 'uuid' }) createdByUserId!: string;
  @ApiProperty({ format: 'uuid' }) createdByEmployeeId!: string;
}

export class OrderObservationSummaryDto {
  @ApiProperty({ type: CollaboratorResponseDto, nullable: true })
  assignee!: CollaboratorResponseDto | null;
  @ApiProperty({ type: [AdminOrderObservationDto] })
  observations!: AdminOrderObservationDto[];
}
