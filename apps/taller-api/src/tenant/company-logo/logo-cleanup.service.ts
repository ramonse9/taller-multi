import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CloudinaryLogoService } from './cloudinary-logo.service';

@Injectable()
export class LogoCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LogoCleanupService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly db: DataSource,
    private readonly storage: CloudinaryLogoService,
  ) {}

  onModuleInit(): void {
    if (this.storage.configured) {
      this.timer = setInterval(() => void this.retryPending(), 60_000);
      this.timer.unref();
    }
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  async retryPending(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const pending = await this.db.query<{ public_id: string }[]>(
        'SELECT public_id FROM public.company_logo_cleanup WHERE available_at <= now() ORDER BY available_at LIMIT 20',
      );
      for (const row of pending) await this.removeIfDue(row.public_id);
    } catch {
      this.logger.warn('No se pudo consultar la limpieza pendiente de logotipos');
    } finally {
      this.running = false;
    }
  }

  async removeIfDue(publicId: string): Promise<void> {
    try {
      await this.db.transaction(async (manager) => {
        const rows = await manager.query<unknown[]>(
          `SELECT 1 FROM public.company_logo_cleanup
           WHERE public_id = $1 AND available_at <= now() FOR UPDATE SKIP LOCKED`,
          [publicId],
        );
        if (!rows.length) return;
        try {
          await this.storage.remove(publicId);
        } catch {
          await manager.query(
            "UPDATE public.company_logo_cleanup SET available_at = now() + interval '5 minutes' WHERE public_id = $1",
            [publicId],
          );
          this.logger.warn('Se reintentará la eliminación de un logotipo en Cloudinary');
          return;
        }
        await manager.query('DELETE FROM public.company_logo_cleanup WHERE public_id = $1', [
          publicId,
        ]);
      });
    } catch {
      this.logger.warn('La limpieza del logotipo sigue pendiente');
    }
  }
}
