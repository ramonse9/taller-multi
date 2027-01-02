import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { PhoneDeviceService } from './phone-device.service';
import { WORKER_LOCATION_HEADERS, WorkerLocationDeniedException } from './worker-location.http';
import { WorkerLocationService } from './worker-location.service';

// Reject empty, repeated (comma-joined) or partially numeric header values.
function numberHeader(value: string | string[] | undefined): number | undefined {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return undefined;
  return Number(value);
}

@Injectable()
export class WorkerLocationGuard implements CanActivate {
  constructor(
    private readonly subscriptions: SubscriptionsService,
    private readonly locations: WorkerLocationService,
    private readonly devices: PhoneDeviceService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const { user, headers } = request;
    if (!user) throw new UnauthorizedException('Sesión requerida');
    if (user.role !== PlatformRole.Worker) return true;
    if (!user.companyId || user.subscription?.companyId !== user.companyId) {
      throw new WorkerLocationDeniedException();
    }

    const workshop = await this.subscriptions.workerLocationSettings(user.companyId);
    if (workshop?.enabled === false) return true;
    // Node keeps only the first User-Agent in headers, even if a second one contradicts it.
    if (
      !workshop?.enabled ||
      request.headersDistinct['user-agent']?.length !== 1 ||
      !this.devices.isPhone(headers)
    ) {
      throw new WorkerLocationDeniedException();
    }

    const allowed = this.locations.isAllowed(workshop, {
      latitude: numberHeader(headers[WORKER_LOCATION_HEADERS.latitude]),
      longitude: numberHeader(headers[WORKER_LOCATION_HEADERS.longitude]),
      accuracy: numberHeader(headers[WORKER_LOCATION_HEADERS.accuracy]),
      timestamp: numberHeader(headers[WORKER_LOCATION_HEADERS.timestamp]),
    });
    if (!allowed) throw new WorkerLocationDeniedException();
    return true;
  }
}
