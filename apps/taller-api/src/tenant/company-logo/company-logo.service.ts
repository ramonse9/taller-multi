import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { TenantSessionService } from '../tenant-session.service';
import { CloudinaryLogoService } from './cloudinary-logo.service';
import { LogoCleanupService } from './logo-cleanup.service';
import { normalizeLogo } from './logo-image';

const LOGO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function logoFolder(companyId: string): string {
  return `taller-multi/${companyId}/logos/`;
}

@Injectable()
export class CompanyLogoService {
  constructor(
    private readonly tenant: TenantSessionService,
    private readonly storage: CloudinaryLogoService,
    private readonly cleanup: LogoCleanupService,
  ) {}

  read(user: AuthenticatedUser): Promise<Buffer> {
    return this.tenant.run(user, async (runner) => {
      const id = await this.currentId(runner, user.companyId!);
      if (!id) throw new NotFoundException('El taller aún no tiene logotipo');
      return this.storage.read(id);
    });
  }

  async replace(user: AuthenticatedUser, file?: Buffer): Promise<void> {
    const png = await normalizeLogo(file);
    this.storage.assertConfigured();
    const id = logoFolder(user.companyId!) + randomUUID();
    // Reserve cleanup before any remote write. A crash or a failed commit leaves
    // this row visible to the retry worker, even if the upload actually succeeded.
    await this.tenant.run(user, (runner) =>
      runner.query(
        "INSERT INTO public.company_logo_cleanup(public_id, available_at) VALUES ($1, now() + interval '5 minutes')",
        [id],
      ),
    );
    const previous = await this.tenant.run(
      user,
      async (runner) => {
        const reserved = await runner.manager.query<{ public_id: string }[]>(
          'WITH claimed AS (DELETE FROM public.company_logo_cleanup WHERE public_id = $1 RETURNING public_id) SELECT * FROM claimed',
          [id],
        );
        if (!reserved.length) throw new ConflictException('La carga caducó. Vuelve a intentarlo');
        const current = await this.currentId(runner, user.companyId!);
        await this.storage.upload(id, png);
        await this.changeReference(runner, user.companyId!, current, id);
        return current;
      },
      'update',
    );
    if (previous) await this.cleanup.removeIfDue(previous);
  }

  async remove(user: AuthenticatedUser): Promise<void> {
    const previous = await this.tenant.run(
      user,
      async (runner) => {
        const current = await this.currentId(runner, user.companyId!);
        if (current) await this.changeReference(runner, user.companyId!, current, null);
        return current;
      },
      'update',
    );
    if (previous) await this.cleanup.removeIfDue(previous);
  }

  private async currentId(runner: QueryRunner, companyId: string): Promise<string | null> {
    const [company] = await runner.manager.query<{ logo_public_id: string | null }[]>(
      'SELECT logo_public_id FROM public.companies WHERE id = $1',
      [companyId],
    );
    const id = company!.logo_public_id;
    const folder = logoFolder(companyId);
    if (id !== null && !(id.startsWith(folder) && LOGO_UUID.test(id.slice(folder.length)))) {
      throw new InternalServerErrorException('Referencia de logotipo inválida');
    }
    return id;
  }

  private async changeReference(
    runner: QueryRunner,
    companyId: string,
    previous: string | null,
    next: string | null,
  ): Promise<void> {
    await runner.query(
      'UPDATE public.companies SET logo_public_id = $1, updated_at = now() WHERE id = $2',
      [next, companyId],
    );
    if (previous) {
      await runner.query('INSERT INTO public.company_logo_cleanup(public_id) VALUES ($1)', [
        previous,
      ]);
    }
  }
}
