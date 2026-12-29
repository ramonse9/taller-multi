import { WORKER_LOCATION_MAX_AGE_MS } from '../subscriptions/subscription.types';
import { WorkerLocationService } from './worker-location.service';

describe('WorkerLocationService', () => {
  const service = new WorkerLocationService();
  const now = Date.UTC(2026, 0, 1, 0, 0, 30);
  const workshop = { latitude: -60, longitude: 10 };
  const reading = { ...workshop, accuracy: 10, timestamp: now };

  beforeEach(() => {
    jest.useFakeTimers({ now });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('calcula en metros y considera la latitud al medir diferencias de longitud', () => {
    const east = { ...workshop, longitude: 11 };
    expect(service.distanceMeters(workshop, workshop)).toBe(0);
    expect(service.distanceMeters(workshop, east)).toBeCloseTo(55_596.93, 2);
    expect(service.distanceMeters(east, workshop)).toBe(service.distanceMeters(workshop, east));
  });

  it('admite los polos y el meridiano ±180, incluso al cruzarlo', () => {
    const north = { latitude: 90, longitude: 180 };
    const south = { latitude: -90, longitude: -180 };
    expect(service.distanceMeters(north, south)).toBeCloseTo(20_015_086.8, 1);
    expect(service.isAllowed(north, { ...reading, ...north })).toBe(true);
    expect(service.isAllowed(south, { ...reading, ...south })).toBe(true);
    const west = { latitude: 0, longitude: -179.9999 };
    const east = { latitude: 0, longitude: 179.9999 };
    expect(service.distanceMeters(west, east)).toBeCloseTo(22.239, 3);
    expect(service.isAllowed(west, { ...reading, ...east })).toBe(true);
  });

  it.each([
    [79.9999, true],
    [80, true],
    [80.0001, false],
    [100, false],
  ] as const)('a %s metros con precisión de 50 metros permite acceso = %s', (meters, expected) => {
    const latitude = workshop.latitude + (meters / 6_371_000) * (180 / Math.PI);
    const position = { ...reading, latitude, accuracy: 50 };
    expect(service.distanceMeters(workshop, position)).toBeCloseTo(meters, 7);
    expect(service.isAllowed(workshop, position)).toBe(expected);
  });

  it('acepta las fronteras de precisión y rechaza valores inválidos incluso en el taller', () => {
    for (const accuracy of [0, 0.01, 49.999, 50]) {
      expect(service.isAllowed(workshop, { ...reading, accuracy })).toBe(true);
    }
    for (const accuracy of [-0.01, 50.001, NaN, Infinity, -Infinity, '5', null, undefined]) {
      expect(service.isAllowed(workshop, { ...reading, accuracy })).toBe(false);
    }
  });

  it('admite hasta 60 segundos inclusive y vuelve a calcular la antigüedad en cada validación', () => {
    expect(WORKER_LOCATION_MAX_AGE_MS).toBe(60_000);
    expect(service.isAllowed(workshop, reading)).toBe(true);
    jest.advanceTimersByTime(WORKER_LOCATION_MAX_AGE_MS);
    expect(service.isAllowed(workshop, reading)).toBe(true);
    jest.advanceTimersByTime(1);
    expect(service.isAllowed(workshop, reading)).toBe(false);
  });

  it('rechaza fechas futuras, inválidas y marcas de tiempo en segundos', () => {
    for (const timestamp of [
      now + 1,
      now - 0.5,
      now / 1000,
      0,
      NaN,
      Infinity,
      String(now),
      null,
      undefined,
    ]) {
      expect(service.isAllowed(workshop, { ...reading, timestamp })).toBe(false);
    }
  });

  it('rechaza puntos incompletos o inválidos del taller y del colaborador sin convertir tipos', () => {
    for (const invalid of [
      null,
      undefined,
      [],
      {},
      '0, 0',
      0,
      false,
      { ...workshop, latitude: null },
    ]) {
      expect(service.distanceMeters(invalid, workshop)).toBeNull();
      expect(service.isAllowed(invalid, reading)).toBe(false);
      expect(service.isAllowed(workshop, invalid)).toBe(false);
    }
    for (const [key, limit] of [
      ['latitude', 90],
      ['longitude', 180],
    ] as const) {
      for (const value of [
        limit + 0.001,
        -limit - 0.001,
        NaN,
        Infinity,
        -Infinity,
        String(workshop[key]),
        null,
        undefined,
      ]) {
        const invalid = { ...reading, [key]: value };
        expect(service.distanceMeters(workshop, invalid)).toBeNull();
        expect(service.isAllowed(workshop, invalid)).toBe(false);
        expect(service.isAllowed(invalid, reading)).toBe(false);
      }
    }
  });
});
