import { beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  destroy: vi.fn(),
  clear: vi.fn(),
  fingerprint: vi.fn(),
  getLimit: vi.fn(),
  registerFailure: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({
  authorizeAdminKey: authMocks.authorize,
  destroyAdminSession: authMocks.destroy,
}));
vi.mock("@/lib/adminLoginRateLimit", () => ({
  clearAdminLoginFailures: authMocks.clear,
  getAdminLoginFingerprint: authMocks.fingerprint,
  getAdminLoginLimit: authMocks.getLimit,
  registerFailedAdminLogin: authMocks.registerFailure,
}));

import { loginAdminAction, logoutAdminAction } from "./authActions";

describe("acciones de autenticación", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.fingerprint.mockResolvedValue("fingerprint");
    authMocks.getLimit.mockResolvedValue({ blocked: false, attemptsRemaining: 5, retryAfterSeconds: 0 });
  });

  it("corta el acceso antes de validar una clave cuando está bloqueado", async () => {
    authMocks.getLimit.mockResolvedValue({ blocked: true, attemptsRemaining: 0, retryAfterSeconds: 120 });
    const result = await loginAdminAction(new FormData());

    expect(result).toMatchObject({ success: false, retryAfterSeconds: 120 });
    expect(authMocks.authorize).not.toHaveBeenCalled();
  });

  it("registra el fallo y devuelve los intentos restantes", async () => {
    authMocks.authorize.mockResolvedValue(false);
    authMocks.registerFailure.mockResolvedValue({ blocked: false, attemptsRemaining: 3, retryAfterSeconds: 0 });
    const data = new FormData();
    data.set("key", "incorrecta");

    expect(await loginAdminAction(data)).toMatchObject({ success: false, attemptsRemaining: 3 });
    expect(authMocks.registerFailure).toHaveBeenCalledWith("fingerprint");
  });

  it("limpia fallos después de un acceso válido", async () => {
    authMocks.authorize.mockResolvedValue(true);
    const data = new FormData();
    data.set("key", "correcta");

    expect(await loginAdminAction(data)).toEqual({ success: true, data: true });
    expect(authMocks.clear).toHaveBeenCalledWith("fingerprint");
  });

  it("devuelve un error controlado cuando la base no está disponible", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    authMocks.getLimit.mockRejectedValue(new Error("database unavailable"));

    expect(await loginAdminAction(new FormData())).toEqual({
      success: false,
      error: "No se pudo conectar con el servicio de administración. Intenta nuevamente más tarde.",
    });
    expect(consoleError).toHaveBeenCalledOnce();

    consoleError.mockRestore();
  });

  it("destruye la sesión al cerrar sesión", async () => {
    expect(await logoutAdminAction()).toEqual({ success: true, data: true });
    expect(authMocks.destroy).toHaveBeenCalledOnce();
  });
});
