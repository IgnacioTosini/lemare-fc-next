"use client";

import { createMatchAction, updateMatchAction } from "@/actions/matchActions";
import type { Match, MatchInput, MatchLocation, MatchStatus } from "@/types";
import { publishSiteDataChange } from "@/lib/siteDataSync";
import { FormEvent, useState } from "react";
import { FiActivity, FiCalendar, FiMapPin, FiSave, FiX } from "react-icons/fi";
import { toast } from "react-toastify";

type Props = { match: Match | null; onClose: () => void; onSaved: () => Promise<void> };

function toLocalInput(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function MatchFormModal({ match, onClose, onSaved }: Props) {
  const [status, setStatus] = useState<MatchStatus>(match?.status ?? "SCHEDULED");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const score = (name: string) => {
      const value = data.get(name);
      return typeof value === "string" && value !== "" ? Number(value) : null;
    };
    const payload: MatchInput = {
      opponentName: String(data.get("opponentName") ?? ""),
      date: new Date(String(data.get("date"))).toISOString(),
      location: String(data.get("location")) as MatchLocation,
      status,
      goalsFor: status === "PLAYED" ? score("goalsFor") : null,
      goalsAgainst: status === "PLAYED" ? score("goalsAgainst") : null,
      notes: String(data.get("notes") ?? "").trim() || null,
    };

    setSaving(true);
    const result = match ? await updateMatchAction(match.id, payload) : await createMatchAction(payload);
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(match ? "Partido actualizado." : "Partido creado.");
    await onSaved();
    publishSiteDataChange("matches");
  };

  return (
    <div className="adminModalBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="adminModal" role="dialog" aria-modal="true" aria-labelledby="match-form-title">
        <header><div><span>Agenda</span><h2 id="match-form-title">{match ? "Editar partido" : "Nuevo partido"}</h2></div><button type="button" onClick={onClose} aria-label="Cerrar" title="Cerrar"><FiX /></button></header>
        <form onSubmit={handleSubmit} className="adminForm matchAdminForm">
          <div className="matchFormBody">
            <section className="matchFormSection">
              <header><FiCalendar /><div><h3>Encuentro</h3><p>Rival y fecha del partido</p></div></header>
              <div className="adminFormGrid">
                <label className="wide">Rival<input name="opponentName" defaultValue={match?.opponentName ?? ""} placeholder="Nombre del equipo rival" required minLength={2} maxLength={120} /></label>
                <label>Fecha y hora<input name="date" type="datetime-local" defaultValue={toLocalInput(match?.date)} required /></label>
                <label>Condición<div className="fieldWithIcon"><FiMapPin /><select name="location" defaultValue={match?.location ?? "HOME"}><option value="HOME">Local</option><option value="AWAY">Visitante</option><option value="NEUTRAL">Neutral</option></select></div></label>
              </div>
            </section>
            <section className="matchFormSection">
              <header><FiActivity /><div><h3>Resultado</h3><p>Estado y marcador final</p></div></header>
              <div className="adminFormGrid scoreGrid">
                <label>Estado<select name="status" value={status} onChange={(event) => setStatus(event.target.value as MatchStatus)}><option value="SCHEDULED">Programado</option><option value="PLAYED">Jugado</option><option value="CANCELLED">Cancelado</option></select></label>
                {status === "PLAYED" && <div className="scoreInputs"><label>Lemare<input name="goalsFor" type="number" min={0} defaultValue={match?.goalsFor ?? 0} required /></label><span>-</span><label>Rival<input name="goalsAgainst" type="number" min={0} defaultValue={match?.goalsAgainst ?? 0} required /></label></div>}
              </div>
            </section>
            <section className="matchFormSection compactSection">
              <header><div><h3>Notas</h3></div></header>
              <div className="adminFormGrid"><label className="wide"><textarea name="notes" defaultValue={match?.notes ?? ""} rows={3} maxLength={2000} placeholder="Observaciones opcionales" /></label></div>
            </section>
          </div>
          <footer><button type="button" className="adminSecondaryButton" onClick={onClose}>Cancelar</button><button type="submit" className="adminPrimaryButton" disabled={saving}><FiSave /> {saving ? "Guardando..." : "Guardar partido"}</button></footer>
        </form>
      </section>
    </div>
  );
}
