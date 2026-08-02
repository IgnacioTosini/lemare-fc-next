"use client";

import { loginAdminAction } from "@/actions/authActions";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { FiArrowRight, FiLock } from "react-icons/fi";

export function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetryAfterSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSeconds]);

  const retryLabel = retryAfterSeconds > 0
    ? `${String(Math.floor(retryAfterSeconds / 60)).padStart(2, "0")}:${String(retryAfterSeconds % 60).padStart(2, "0")}`
    : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await loginAdminAction(formData);
      if (!result.success) {
        setError(result.error);
        setAttemptsRemaining(result.attemptsRemaining ?? null);
        setRetryAfterSeconds(result.retryAfterSeconds ?? 0);
        return;
      }
      setError(null);
      setAttemptsRemaining(null);
      setRetryAfterSeconds(0);
      router.refresh();
    });
  };

  return (
    <section className="adminLogin">
      <form onSubmit={handleSubmit}>
        <div className="adminLoginBrand"><Image src="/escudoDelLemareFC.png" alt="Lemare FC" width={54} height={54} priority /><div><strong>Lemare FC</strong><span>Panel administrativo</span></div></div>
        <div className="adminLoginHeading"><h1>Acceso al equipo</h1><p>Ingresa con tu clave de administración.</p></div>
        <label htmlFor="admin-key">Clave de acceso<div className="adminPasswordField"><FiLock /><input id="admin-key" name="key" type="password" autoComplete="current-password" placeholder="••••••••" required autoFocus disabled={pending || retryAfterSeconds > 0} /></div></label>
        {error && <p className="error" role="alert">{error}</p>}
        {attemptsRemaining !== null && retryAfterSeconds === 0 && <p className="adminAttempts" aria-live="polite">{attemptsRemaining} {attemptsRemaining === 1 ? "intento disponible" : "intentos disponibles"}</p>}
        <button type="submit" disabled={pending || retryAfterSeconds > 0}>
          {pending ? "Ingresando..." : retryLabel ? <span>Reintentar en {retryLabel}</span> : <><span>Ingresar</span><FiArrowRight /></>}
        </button>
      </form>
    </section>
  );
}
