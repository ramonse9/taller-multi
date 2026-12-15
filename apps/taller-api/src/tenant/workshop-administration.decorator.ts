import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import { RequiresSubscription, SubscriptionGuard } from '../subscriptions/subscription.guard';

export const WorkshopAdministration = () =>
  applyDecorators(
    UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard),
    Roles(PlatformRole.CompanyAdmin, PlatformRole.Admin),
    RequiresSubscription(),
  );
