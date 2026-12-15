import { QueryRunner } from 'typeorm';
import { UpdateWorkshopInformationDto } from '../tenant/workshop-information/dto/workshop-information.dto';
import { readWorkshopInformation } from '../tenant/workshop-information/workshop-information-query';

export interface PdfWorkshop {
  name: string;
  contactAddress: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  logo: Buffer | null;
}

export async function readPdfWorkshop(
  runner: QueryRunner,
  companyId: string,
  draft?: UpdateWorkshopInformationDto,
): Promise<PdfWorkshop> {
  const { workshopDisplayName, contactAddress, contactPhone, contactEmail } =
    await readWorkshopInformation(runner, companyId, draft);
  return { name: workshopDisplayName, contactAddress, contactPhone, contactEmail, logo: null };
}
