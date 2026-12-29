import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { WORKER_LOCATION_HEADERS } from '../auth/worker-location.http';

export function corsOptions(origins: string): CorsOptions {
  const allowedOrigins = new Set(
    origins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
  return {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept',
      ...Object.values(WORKER_LOCATION_HEADERS),
    ],
    exposedHeaders: ['Content-Disposition'],
  };
}
