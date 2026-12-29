import { ForbiddenException } from '@nestjs/common';

// Node exposes request header names in lowercase.
export const WORKER_LOCATION_HEADERS = {
  latitude: 'x-worker-latitude',
  longitude: 'x-worker-longitude',
  accuracy: 'x-worker-accuracy',
  timestamp: 'x-worker-timestamp',
} as const;

export class WorkerLocationDeniedException extends ForbiddenException {
  readonly code = 'WORKER_LOCATION_DENIED';

  constructor() {
    super('Información no disponible');
  }
}
