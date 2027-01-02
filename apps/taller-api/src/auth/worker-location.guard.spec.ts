import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { PhoneDeviceService } from './phone-device.service';
import { WorkerLocationGuard } from './worker-location.guard';
import { WorkerLocationDeniedException } from './worker-location.http';
import { WorkerLocationService } from './worker-location.service';

describe('WorkerLocationGuard', () => {
  const worker = { role: PlatformRole.Worker, companyId: 'a', subscription: { companyId: 'a' } };
  const settings = { enabled: true, latitude: 10, longitude: -100 };
  const phone = {
    'user-agent': 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  };
  const location = {
    'x-worker-latitude': '10',
    'x-worker-longitude': '-100',
    'x-worker-accuracy': '50',
    'x-worker-timestamp': String(Date.UTC(2026, 0, 1)),
  };

  function fixture() {
    const workerLocationSettings = jest.fn().mockResolvedValue(settings);
    const guard = new WorkerLocationGuard(
      { workerLocationSettings } as unknown as SubscriptionsService,
      new WorkerLocationService(),
      new PhoneDeviceService(),
    );
    const check = (user?: object, headers: Record<string, string> = {}) => {
      const headersDistinct = Object.fromEntries(
        Object.entries(headers).map(([key, value]) => [key, [value]]),
      );
      return guard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ user, headers, headersDistinct }) }),
      } as unknown as ExecutionContext);
    };
    return { check, workerLocationSettings };
  }

  it('exige sesión y deja a los administradores fuera de la restricción', async () => {
    const { check, workerLocationSettings } = fixture();
    await expect(check()).rejects.toThrow(UnauthorizedException);
    await expect(check({ role: PlatformRole.CompanyAdmin })).resolves.toBe(true);
    expect(workerLocationSettings).not.toHaveBeenCalled();
  });

  it('rechaza una suscripción ajena o sin configuración vigente', async () => {
    const { check, workerLocationSettings } = fixture();
    await expect(check({ ...worker, companyId: 'b' })).rejects.toThrow(
      WorkerLocationDeniedException,
    );
    expect(workerLocationSettings).not.toHaveBeenCalled();
    workerLocationSettings.mockResolvedValueOnce(null);
    await expect(check(worker)).rejects.toThrow(WorkerLocationDeniedException);
  });

  it('evalúa de nuevo el dispositivo, la ubicación y la configuración en la misma sesión', async () => {
    const { check, workerLocationSettings } = fixture();
    jest.spyOn(Date, 'now').mockReturnValue(Number(location['x-worker-timestamp']));
    try {
      await expect(check(worker, { ...phone, ...location })).resolves.toBe(true);
      await expect(check(worker, location)).rejects.toThrow(WorkerLocationDeniedException);
      await expect(check(worker, phone)).rejects.toThrow(WorkerLocationDeniedException);
      workerLocationSettings.mockResolvedValueOnce({ ...settings, enabled: false });
      await expect(check(worker)).resolves.toBe(true);
      await expect(check(worker)).rejects.toThrow(WorkerLocationDeniedException);
      expect(workerLocationSettings).toHaveBeenCalledTimes(5);
    } finally {
      jest.restoreAllMocks();
    }
  });
});
