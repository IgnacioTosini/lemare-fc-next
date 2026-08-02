export const ADMIN_LOGIN_MAX_ATTEMPTS = 5;
export const ADMIN_LOGIN_WINDOW_MINUTES = 15;
export const ADMIN_LOGIN_LOCK_MINUTES = 30;

export type AdminLoginThrottleRow = {
  attempts: number;
  windowStartedAt: Date;
  lockedUntil: Date | null;
};

export type AdminLoginLimit = {
  blocked: boolean;
  attemptsRemaining: number;
  retryAfterSeconds: number;
};

export function getLoginLimitFromRow(
  row: AdminLoginThrottleRow | undefined,
  now = Date.now(),
): AdminLoginLimit {
  if (!row) {
    return { blocked: false, attemptsRemaining: ADMIN_LOGIN_MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  const windowExpired = now - row.windowStartedAt.getTime() >= ADMIN_LOGIN_WINDOW_MINUTES * 60_000;
  const retryAfterSeconds = row.lockedUntil
    ? Math.max(0, Math.ceil((row.lockedUntil.getTime() - now) / 1000))
    : 0;

  if (retryAfterSeconds > 0) {
    return { blocked: true, attemptsRemaining: 0, retryAfterSeconds };
  }

  return {
    blocked: false,
    attemptsRemaining: windowExpired
      ? ADMIN_LOGIN_MAX_ATTEMPTS
      : Math.max(0, ADMIN_LOGIN_MAX_ATTEMPTS - row.attempts),
    retryAfterSeconds: 0,
  };
}
