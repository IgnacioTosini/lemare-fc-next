"use server";

import { authorizeAdminKey, destroyAdminSession } from "@/lib/adminAuth";
import {
  clearAdminLoginFailures,
  getAdminLoginFingerprint,
  getAdminLoginLimit,
  registerFailedAdminLogin,
} from "@/lib/adminLoginRateLimit";
import type { ActionResult } from "@/types";

type AdminLoginResult =
  | { success: true; data: true }
  | {
      success: false;
      error: string;
      attemptsRemaining?: number;
      retryAfterSeconds?: number;
    };

export async function loginAdminAction(formData: FormData): Promise<AdminLoginResult> {
  try {
    const fingerprint = await getAdminLoginFingerprint();
    const currentLimit = await getAdminLoginLimit(fingerprint);
    if (currentLimit.blocked) {
      return {
        success: false,
        error: "Se alcanzó el límite de intentos. Espera antes de volver a probar.",
        retryAfterSeconds: currentLimit.retryAfterSeconds,
      };
    }

    const key = formData.get("key");
    if (typeof key !== "string" || !(await authorizeAdminKey(key))) {
      const nextLimit = await registerFailedAdminLogin(fingerprint);
      return {
        success: false,
        error: nextLimit.blocked
          ? "Se alcanzó el límite de intentos. El acceso quedó bloqueado temporalmente."
          : "La clave de administración no es válida.",
        attemptsRemaining: nextLimit.attemptsRemaining,
        retryAfterSeconds: nextLimit.retryAfterSeconds || undefined,
      };
    }

    await clearAdminLoginFailures(fingerprint);
    return { success: true, data: true };
  } catch (error) {
    console.error("[admin-auth] No se pudo completar el inicio de sesión.", error);
    return {
      success: false,
      error: "No se pudo conectar con el servicio de administración. Intenta nuevamente más tarde.",
    };
  }
}

export async function logoutAdminAction(): Promise<ActionResult<true>> {
  await destroyAdminSession();
  return { success: true, data: true };
}
