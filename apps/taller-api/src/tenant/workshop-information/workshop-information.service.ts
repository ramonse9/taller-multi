import { Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { TenantSessionService } from '../tenant-session.service';
import {
  UpdateWorkshopInformationDto,
  WorkshopInformationResponseDto,
} from './dto/workshop-information.dto';

@Injectable()
export class WorkshopInformationService {
  constructor(private readonly tenant: TenantSessionService) {}

  get(user: AuthenticatedUser): Promise<WorkshopInformationResponseDto> {
    return this.tenant.run(user, (runner) => this.read(runner, user.companyId!));
  }

  update(
    user: AuthenticatedUser,
    { displayName, contactAddress, contactPhone, contactEmail }: UpdateWorkshopInformationDto,
  ): Promise<WorkshopInformationResponseDto> {
    const changes = { displayName, contactAddress, contactPhone, contactEmail };
    return this.tenant.run(
      user,
      async (runner) => {
        const companyId = user.companyId!;
        if (Object.values(changes).some((value) => value !== undefined)) {
          await runner.manager.update(Company, { id: companyId }, changes);
        }
        return this.read(runner, companyId);
      },
      'update',
    );
  }

  private async read(runner: QueryRunner, id: string): Promise<WorkshopInformationResponseDto> {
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
}
