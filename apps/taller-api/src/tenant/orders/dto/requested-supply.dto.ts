import { CollaboratorResponseDto } from '../../collaborators/dto/collaborator.dto';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  ValidateBy,
  IsObject,
  IsString,
  Length,
  Max,
  Min,
  NotContains,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RequestedSupplyInputDto {
  @ApiProperty({ example: 'Líquido de frenos', minLength: 1, maxLength: 300 })
  @Transform(trim)
  @IsString()
  @NotContains('\u0000')
  @Length(1, 300)
  description!: string;

  @ApiProperty({ example: 0.5, minimum: 0.001, maximum: 999999999.999, multipleOf: 0.001 })
  @ValidateBy({
    name: 'supplyQuantity',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'number' && Number.isFinite(value) && Number(value.toFixed(3)) === value,
      defaultMessage: () => 'La cantidad debe ser un número con hasta tres decimales',
    },
  })
  @Min(0.001)
  @Max(999999999.999)
  quantity!: number;

  @ApiProperty({ example: 'litros', minLength: 1, maxLength: 80 })
  @Transform(trim)
  @IsString()
  @NotContains('\u0000')
  @Length(1, 80)
  unit!: string;
}

export class RequestSuppliesDto {
  @ApiProperty({ type: [RequestedSupplyInputDto], minItems: 1, maxItems: 50 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => RequestedSupplyInputDto)
  items!: RequestedSupplyInputDto[];
}

export class RequestedSupplyDto {
  @ApiProperty() id!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ example: '0.500' }) quantity!: string;
  @ApiProperty() unit!: string;
  @ApiProperty() createdByName!: string;
  @ApiProperty() createdAt!: Date;
}

export class AdminRequestedSupplyDto extends RequestedSupplyDto {
  @ApiProperty({ format: 'uuid' }) createdByUserId!: string;
  @ApiProperty({ format: 'uuid' }) createdByEmployeeId!: string;
}

export class OrderSupplySummaryDto {
  @ApiProperty({ type: CollaboratorResponseDto, nullable: true })
  assignee!: CollaboratorResponseDto | null;
  @ApiProperty({ type: [AdminRequestedSupplyDto] })
  requestedSupplies!: AdminRequestedSupplyDto[];
}
