import { QueryRunner } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { WorkshopInformationResponseDto } from './dto/workshop-information.dto';

/** Reads only the profile fields in the caller's authorized company transaction. */
export async function readWorkshopInformation(
  runner: QueryRunner,
  id: string,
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
    },
  });
  return {
    displayName: company.displayName,
    workshopDisplayName: company.workshopDisplayName,
    contactAddress: company.contactAddress,
    contactPhone: company.contactPhone,
    contactEmail: company.contactEmail,
  };
}
