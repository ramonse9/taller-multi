import { CreateTenantAdminDto } from '../../../platform-users/dto/user.dto';
import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsString, Length, NotContains, ValidateIf } from 'class-validator';

export class CreateCollaboratorDto {
  @ApiProperty({ minLength: 1, maxLength: 180, example: 'Ana María López' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @Length(1, 180)
  @NotContains('\u0000')
  fullName!: string;
}

export class UpdateCollaboratorDto extends PartialType(CreateCollaboratorDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional()
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}

export class CollaboratorResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() isActive!: boolean;
}

export class CreateWorkerAccountDto extends PickType(CreateTenantAdminDto, [
  'username',
  'password',
] as const) {}

export class WorkerAccountStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}

export class WorkerAccountDto {
  @ApiProperty() loginName!: string;
  @ApiProperty() isActive!: boolean;
}

export class CollaboratorDirectoryDto extends CollaboratorResponseDto {
  @ApiPropertyOptional({ type: WorkerAccountDto })
  account?: WorkerAccountDto;
}
