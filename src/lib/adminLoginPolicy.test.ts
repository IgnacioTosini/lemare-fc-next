import { describe, expect, it } from "vitest";
import {
  ADMIN_LOGIN_MAX_ATTEMPTS,
  getLoginLimitFromRow,
} from "./adminLoginPolicy";

const NOW = Date.UTC(2026, 7, 1, 15, 0, 0);

describe("getLoginLimitFromRow", () => {
  it("entrega todos los intentos cuando no hay registro", () => {
    expect(getLoginLimitFromRow(undefined, NOW)).toEqual({
      blocked: false,
      attemptsRemaining: ADMIN_LOGIN_MAX_ATTEMPTS,
      retryAfterSeconds: 0,
    });
  });

  it("descuenta los intentos realizados dentro de la ventana", () => {
    expect(getLoginLimitFromRow({
      attempts: 3,
      windowStartedAt: new Date(NOW - 5 * 60_000),
      lockedUntil: null,
    }, NOW).attemptsRemaining).toBe(2);
  });

  it("reinicia los intentos cuando vence la ventana", () => {
    expect(getLoginLimitFromRow({
      attempts: 4,
      windowStartedAt: new Date(NOW - 16 * 60_000),
      lockedUntil: null,
    }, NOW).attemptsRemaining).toBe(ADMIN_LOGIN_MAX_ATTEMPTS);
  });

  it("mantiene el bloqueo y redondea el tiempo restante", () => {
    expect(getLoginLimitFromRow({
      attempts: 5,
      windowStartedAt: new Date(NOW - 10 * 60_000),
      lockedUntil: new Date(NOW + 90_500),
    }, NOW)).toEqual({ blocked: true, attemptsRemaining: 0, retryAfterSeconds: 91 });
  });
});
