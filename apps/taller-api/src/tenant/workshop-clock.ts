import { QueryRunner } from 'typeorm';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';

// The first company administrator defines the workshop timezone, regardless of the viewer.
export async function workshopClock(runner: QueryRunner, companyId: string, now = new Date()) {
  const [clock] = await runner.manager.query<
    Array<{ localDate: string; upcomingFrom: string; localTime: string }>
  >(
    `SELECT to_char(local_now, 'YYYY-MM-DD') AS "localDate",
            to_char(local_now::date + 7, 'YYYY-MM-DD') AS "upcomingFrom",
            to_char(local_now, 'HH24:MI') AS "localTime"
     FROM (
       SELECT $3::timestamptz AT TIME ZONE COALESCE((
         SELECT timezone_code FROM public.users
         WHERE company_id = $1 AND role = $2
         ORDER BY created_at ASC, id ASC
         LIMIT 1
       ), 'America/Mazatlan') AS local_now
     ) clock`,
    [companyId, PlatformRole.CompanyAdmin, now],
  );
  return clock!;
}
