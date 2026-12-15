import { QueryRunner } from 'typeorm';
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
): Promise<PdfWorkshop> {
  const { workshopDisplayName, contactAddress, contactPhone, contactEmail } =
    await readWorkshopInformation(runner, companyId);
  return { name: workshopDisplayName, contactAddress, contactPhone, contactEmail, logo: null };
}
