import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  NotContains,
  ValidateIf,
} from 'class-validator';
import { WORKSHOP_INFORMATION_LIMITS } from '../../../companies/entities/company.entity';
import { WORKSHOP_LOGO_SIZES, WorkshopLogoSize } from '../../../companies/workshop-logo-size';

const trimToNull = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() || null : value;

export class UpdateWorkshopInformationDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: WORKSHOP_INFORMATION_LIMITS.displayName,
    description: 'Nombre visible personalizado. Un valor vacío restablece el nombre del taller.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(WORKSHOP_INFORMATION_LIMITS.displayName)
  @NotContains('\u0000')
  displayName?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: WORKSHOP_INFORMATION_LIMITS.contactAddress,
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(WORKSHOP_INFORMATION_LIMITS.contactAddress)
  @NotContains('\u0000')
  contactAddress?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: WORKSHOP_INFORMATION_LIMITS.contactPhone,
    example: '+52 (669) 555-0100',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(WORKSHOP_INFORMATION_LIMITS.contactPhone)
  @Matches(/^\+?(?:\d|\(\d+\)|[ .-])+$/, { message: 'Escribe un teléfono válido.' })
  @Matches(/^(?:\D*\d){7,15}\D*$/, { message: 'El teléfono debe tener de 7 a 15 dígitos.' })
  contactPhone?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: WORKSHOP_INFORMATION_LIMITS.contactEmail,
    format: 'email',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(WORKSHOP_INFORMATION_LIMITS.contactEmail)
  @IsEmail({}, { message: 'Escribe un correo de contacto válido.' })
  contactEmail?: string | null;

  @ApiPropertyOptional({ enum: WORKSHOP_LOGO_SIZES })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(WORKSHOP_LOGO_SIZES)
  logoSize?: WorkshopLogoSize;
}

export class WorkshopInformationResponseDto {
  @ApiProperty({ type: String, nullable: true }) displayName!: string | null;
  @ApiProperty({ description: 'Nombre visible efectivo del taller.' }) workshopDisplayName!: string;
  @ApiProperty({ type: String, nullable: true }) contactAddress!: string | null;
  @ApiProperty({ type: String, nullable: true }) contactPhone!: string | null;
  @ApiProperty({ type: String, nullable: true }) contactEmail!: string | null;
  @ApiProperty({ enum: WORKSHOP_LOGO_SIZES }) logoSize!: WorkshopLogoSize;
}
