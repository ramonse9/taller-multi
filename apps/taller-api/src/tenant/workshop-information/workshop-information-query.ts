import { QueryRunner } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import {
  UpdateWorkshopInformationDto,
  WorkshopInformationResponseDto,
} from './dto/workshop-information.dto';

/** Reads only the profile fields in the caller's authorized company transaction. */
export async function readWorkshopInformation(
  runner: QueryRunner,
  id: string,
  draft: UpdateWorkshopInformationDto = {},
): Promise<WorkshopInformationResponseDto> {
  const company = await runner.manager.findOneOrFail(Company, {
    where: { id },
    select: {
      id: true,
      name: true,
      displayName: true,
      contactAddress: true,
      contactPhone: true,
      contactEmail: true,
      logoSize: true,
    },
  });
  const {
    displayName = company.displayName,
    contactAddress = company.contactAddress,
    contactPhone = company.contactPhone,
    contactEmail = company.contactEmail,
    logoSize = company.logoSize,
  } = draft;
  company.displayName = displayName;
  return {
    displayName,
    workshopDisplayName: company.workshopDisplayName,
    contactAddress,
    contactPhone,
    contactEmail,
    logoSize,
  };
}
