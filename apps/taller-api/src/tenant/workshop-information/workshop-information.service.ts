import { Injectable } from '@nestjs/common';
import { Company } from '../../companies/entities/company.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { TenantSessionService } from '../tenant-session.service';
import {
  UpdateWorkshopInformationDto,
  WorkshopInformationResponseDto,
} from './dto/workshop-information.dto';
import { readWorkshopInformation } from './workshop-information-query';

@Injectable()
export class WorkshopInformationService {
  constructor(private readonly tenant: TenantSessionService) {}

  get(user: AuthenticatedUser): Promise<WorkshopInformationResponseDto> {
    return this.tenant.run(user, (runner) => readWorkshopInformation(runner, user.companyId!));
  }

  update(
    user: AuthenticatedUser,
    { displayName, contactAddress, contactPhone, contactEmail, logoSize }: UpdateWorkshopInformationDto,
  ): Promise<WorkshopInformationResponseDto> {
    const changes = { displayName, contactAddress, contactPhone, contactEmail, logoSize };
    return this.tenant.run(
      user,
      async (runner) => {
        const companyId = user.companyId!;
        if (Object.values(changes).some((value) => value !== undefined)) {
          await runner.manager.update(Company, { id: companyId }, changes);
        }
        return readWorkshopInformation(runner, companyId);
      },
      'update',
    );
  }
}
