import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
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
