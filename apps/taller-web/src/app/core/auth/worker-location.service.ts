import { DOCUMENT, inject, Injectable } from "@angular/core";
import { PhoneDeviceService } from "./phone-device.service";
import { workerLocationMessages } from "./worker-location-error";

const maxAgeMs = 60_000;

export interface WorkerLocationReading {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export class LocationReadError extends Error {
  constructor(readonly permissionDenied = false) {
    super(
      permissionDenied
        ? workerLocationMessages.WORKER_LOCATION_PERMISSION_DENIED
        : workerLocationMessages.WORKER_LOCATION_DENIED,
    );
  }
}

@Injectable({ providedIn: "root" })
export class WorkerLocationService {
  private readonly document = inject(DOCUMENT);
  private readonly devices = inject(PhoneDeviceService);
  private pending?: {
    session: object;
    reading: Promise<WorkerLocationReading>;
  };

  // Share only a pending browser request, never a previous fix or another session's reading.
  read(session: object): Promise<WorkerLocationReading> {
    if (!this.devices.isPhone()) return Promise.reject(new LocationReadError());
    if (this.pending?.session === session) return this.pending.reading;
    const reading = this.requestPosition().finally(() => {
      if (this.pending?.reading === reading) this.pending = undefined;
    });
    this.pending = { session, reading };
    return reading;
  }

  private requestPosition(): Promise<WorkerLocationReading> {
    return new Promise((resolve, reject) => {
      const geo = this.document.defaultView?.navigator.geolocation;
      if (!geo) return reject(new LocationReadError());
      geo.getCurrentPosition(
        ({ coords: { latitude, longitude, accuracy }, timestamp }) => {
          const age = Date.now() - timestamp;
          if (
            !Number.isSafeInteger(timestamp) ||
            age < 0 ||
            age > maxAgeMs ||
            ![latitude, longitude, accuracy].every(Number.isFinite)
          ) {
            reject(new LocationReadError());
            return;
          }
          resolve({ latitude, longitude, accuracy, timestamp });
        },
        (error) => reject(new LocationReadError(error.code === 1)),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
      );
    });
  }
}
