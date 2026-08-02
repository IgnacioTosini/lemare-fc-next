import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_LOGIN_LOCK_MINUTES,
  ADMIN_LOGIN_MAX_ATTEMPTS,
  ADMIN_LOGIN_WINDOW_MINUTES,
  getLoginLimitFromRow,
  type AdminLoginLimit,
  type AdminLoginThrottleRow,
} from "@/lib/adminLoginPolicy";

export type { AdminLoginLimit } from "@/lib/adminLoginPolicy";

export async function getAdminLoginFingerprint(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientAddress = forwardedFor || requestHeaders.get("x-real-ip") || "unknown";
  const salt = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SECRET_KEY || "lemare-admin-login";

  return createHash("sha256").update(`${salt}:${clientAddress}`).digest("hex");
}

export async function getAdminLoginLimit(fingerprint: string): Promise<AdminLoginLimit> {
  const rows = await prisma.$queryRaw<AdminLoginThrottleRow[]>`
    SELECT
      "attempts",
      "window_started_at" AS "windowStartedAt",
      "locked_until" AS "lockedUntil"
    FROM "admin_login_throttles"
    WHERE "fingerprint" = ${fingerprint}
    LIMIT 1
  `;

  return getLoginLimitFromRow(rows[0]);
}

export async function registerFailedAdminLogin(fingerprint: string): Promise<AdminLoginLimit> {
  const rows = await prisma.$queryRaw<AdminLoginThrottleRow[]>`
    INSERT INTO "admin_login_throttles" (
      "fingerprint",
      "attempts",
      "window_started_at",
      "locked_until",
      "updated_at"
    )
    VALUES (${fingerprint}, 1, CURRENT_TIMESTAMP, NULL, CURRENT_TIMESTAMP)
    ON CONFLICT ("fingerprint") DO UPDATE SET
      "attempts" = CASE
        WHEN "admin_login_throttles"."locked_until" > CURRENT_TIMESTAMP
          THEN "admin_login_throttles"."attempts"
        WHEN "admin_login_throttles"."window_started_at" <= CURRENT_TIMESTAMP - make_interval(mins => CAST(${ADMIN_LOGIN_WINDOW_MINUTES} AS integer))
          THEN 1
        ELSE "admin_login_throttles"."attempts" + 1
      END,
      "window_started_at" = CASE
        WHEN "admin_login_throttles"."window_started_at" <= CURRENT_TIMESTAMP - make_interval(mins => CAST(${ADMIN_LOGIN_WINDOW_MINUTES} AS integer))
          THEN CURRENT_TIMESTAMP
        ELSE "admin_login_throttles"."window_started_at"
      END,
      "locked_until" = CASE
        WHEN "admin_login_throttles"."locked_until" > CURRENT_TIMESTAMP
          THEN "admin_login_throttles"."locked_until"
        WHEN (
          CASE
            WHEN "admin_login_throttles"."window_started_at" <= CURRENT_TIMESTAMP - make_interval(mins => CAST(${ADMIN_LOGIN_WINDOW_MINUTES} AS integer))
              THEN 1
            ELSE "admin_login_throttles"."attempts" + 1
          END
        ) >= CAST(${ADMIN_LOGIN_MAX_ATTEMPTS} AS integer)
          THEN CURRENT_TIMESTAMP + make_interval(mins => CAST(${ADMIN_LOGIN_LOCK_MINUTES} AS integer))
        ELSE NULL
      END,
      "updated_at" = CURRENT_TIMESTAMP
    RETURNING
      "attempts",
      "window_started_at" AS "windowStartedAt",
      "locked_until" AS "lockedUntil"
  `;

  void prisma.$executeRaw`
    DELETE FROM "admin_login_throttles"
    WHERE "updated_at" < CURRENT_TIMESTAMP - INTERVAL '7 days'
  `.catch(() => undefined);

  return getLoginLimitFromRow(rows[0]);
}

export async function clearAdminLoginFailures(fingerprint: string): Promise<void> {
  await prisma.$executeRaw`
    DELETE FROM "admin_login_throttles"
    WHERE "fingerprint" = ${fingerprint}
  `;
}
