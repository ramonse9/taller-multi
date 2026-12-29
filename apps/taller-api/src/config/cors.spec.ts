import { Test } from '@nestjs/testing';
import { corsOptions } from './cors';

it('acepta los encabezados de ubicación en el preflight solo desde orígenes permitidos', async () => {
  const moduleRef = await Test.createTestingModule({}).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  const origin = 'http://localhost:4200';
  app.enableCors(corsOptions(origin));
  try {
    await app.listen(0, '127.0.0.1');
    const url = (await app.getUrl()) + '/api/worker-orders';
    const requested = [
      'authorization',
      'content-type',
      'x-worker-latitude',
      'x-worker-longitude',
      'x-worker-accuracy',
      'x-worker-timestamp',
    ];
    const preflight = (source: string, method: string) =>
      fetch(url, {
        method: 'OPTIONS',
        headers: {
          Origin: source,
          'Access-Control-Request-Method': method,
          'Access-Control-Request-Headers': requested.join(','),
        },
      });
    for (const method of ['GET', 'POST']) {
      const response = await preflight(origin, method);
      expect(response.status).toBe(204);
      expect(response.headers.get('access-control-allow-origin')).toBe(origin);
      expect(response.headers.get('access-control-allow-methods')).toContain(method);
      expect(
        response.headers.get('access-control-allow-headers')?.toLowerCase().split(/,\s*/),
      ).toEqual(expect.arrayContaining(requested));
    }
    const denied = await preflight('https://externo.example', 'POST');
    expect(denied.headers.has('access-control-allow-origin')).toBe(false);
  } finally {
    await app.close();
  }
});
