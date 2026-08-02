import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { createAdminSessionToken, isAdminSessionTokenValid } from "./adminAuth";

describe("sesiones administrativas", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_ACCESS_KEY", "access-key-for-tests");
    vi.stubEnv("ADMIN_SESSION_SECRET", "session-secret-for-tests-with-enough-entropy");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("acepta un token firmado antes de vencer", () => {
    const now = Date.UTC(2026, 7, 1, 12);
    const token = createAdminSessionToken(now);
    expect(isAdminSessionTokenValid(token, now + 60_000)).toBe(true);
  });

  it("rechaza tokens vencidos o manipulados", () => {
    const now = Date.UTC(2026, 7, 1, 12);
    const token = createAdminSessionToken(now);
    expect(isAdminSessionTokenValid(token, now + 9 * 60 * 60_000)).toBe(false);
    expect(isAdminSessionTokenValid(`${token}x`, now)).toBe(false);
  });

  it("invalida sesiones cuando rota el secreto", () => {
    const token = createAdminSessionToken();
    vi.stubEnv("ADMIN_SESSION_SECRET", "a-different-session-secret-for-tests");
    expect(isAdminSessionTokenValid(token)).toBe(false);
  });
});
