"use client";

import { replaceMatchStatsAction } from "@/actions/matchActions";
import type { Match, Player } from "@/types";
import { publishSiteDataChange } from "@/lib/siteDataSync";
import { useMemo, useState } from "react";
import { FiCheckSquare, FiSave, FiSquare, FiUsers, FiX } from "react-icons/fi";
import { toast } from "react-toastify";

type Props = { match: Match; players: Player[]; onClose: () => void; onSaved: () => Promise<void> };

type StatRow = {
  playerId: number;
  name: string;
  number: number | null;
  included: boolean;
  started: boolean;
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
};

export function MatchStatsModal({ match, players, onClose, onSaved }: Props) {
  const initialRows = useMemo<StatRow[]>(() => {
    const saved = new Map(match.playerStats.map((stat) => [stat.playerId, stat]));
    return players
      .filter((player) => (player.active && player.position !== "Cuerpo Técnico" && player.position !== "Admin") || saved.has(player.id))
      .sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name))
      .map((player) => {
        const stat = saved.get(player.id);
        return {
          playerId: player.id,
          name: player.name,
          number: player.number,
          included: Boolean(stat),
          started: stat?.started ?? false,
          minutesPlayed: stat?.minutesPlayed ?? 0,
          goals: stat?.goals ?? 0,
          assists: stat?.assists ?? 0,
          yellowCards: stat?.yellowCards ?? 0,
          redCards: stat?.redCards ?? 0,
        };
      });
  }, [match.playerStats, players]);

  const [rows, setRows] = useState(initialRows);
  const [saving, setSaving] = useState(false);
  const updateRow = (playerId: number, patch: Partial<StatRow>) => setRows((current) => current.map((row) => row.playerId === playerId ? { ...row, ...patch } : row));

  const saveStats = async () => {
    setSaving(true);
    const result = await replaceMatchStatsAction(match.id, rows.filter((row) => row.included).map((row) => ({
      playerId: row.playerId,
      matchId: match.id,
      goals: row.goals,
      assists: row.assists,
      yellowCards: row.yellowCards,
      redCards: row.redCards,
      minutesPlayed: row.minutesPlayed,
      started: row.started,
      played: true,
    })));
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(`Estadísticas guardadas para ${result.data} jugadores.`);
    await onSaved();
    publishSiteDataChange("stats");
  };

  return (
    <div className="adminModalBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="adminModal statsModal" role="dialog" aria-modal="true" aria-labelledby="stats-form-title">
        <header>
          <div><span>Planilla del partido</span><h2 id="stats-form-title">Lemare FC vs {match.opponentName}</h2><p>{new Date(match.date).toLocaleDateString("es-AR")}</p></div>
          <button type="button" onClick={onClose} aria-label="Cerrar" title="Cerrar"><FiX /></button>
        </header>
        <div className="statsSelectionBar">
          <div><FiUsers /><strong>{rows.filter((row) => row.included).length}</strong><span>seleccionados</span></div>
          <div><button type="button" onClick={() => setRows((current) => current.map((row) => ({ ...row, included: true })))}><FiCheckSquare /> Seleccionar todos</button><button type="button" onClick={() => setRows((current) => current.map((row) => ({ ...row, included: false, started: false })))}><FiSquare /> Limpiar</button></div>
        </div>
        <div className="adminTableWrap statsTableWrap">
          <table className="adminTable statsTable">
            <thead><tr><th>Jugó</th><th>Jugador</th><th>Titular</th><th>Min</th><th>G</th><th>A</th><th>TA</th><th>TR</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.playerId} className={!row.included ? "disabledRow" : ""}>
                <td data-label="Jugó"><input type="checkbox" checked={row.included} onChange={(event) => updateRow(row.playerId, { included: event.target.checked, started: event.target.checked ? row.started : false })} aria-label={`Participó ${row.name}`} /></td>
                <td data-label="Jugador"><strong>{row.number ? `#${row.number} ` : ""}{row.name}</strong></td>
                <td data-label="Titular"><input type="checkbox" checked={row.started} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { started: event.target.checked })} aria-label={`Titular ${row.name}`} /></td>
                <td data-label="Minutos"><input type="number" min={0} max={300} value={row.minutesPlayed} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { minutesPlayed: Number(event.target.value) })} aria-label={`Minutos de ${row.name}`} /></td>
                <td data-label="Goles"><input type="number" min={0} value={row.goals} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { goals: Number(event.target.value) })} aria-label={`Goles de ${row.name}`} /></td>
                <td data-label="Asistencias"><input type="number" min={0} value={row.assists} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { assists: Number(event.target.value) })} aria-label={`Asistencias de ${row.name}`} /></td>
                <td data-label="Amarillas"><input type="number" min={0} value={row.yellowCards} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { yellowCards: Number(event.target.value) })} aria-label={`Tarjetas amarillas de ${row.name}`} /></td>
                <td data-label="Rojas"><input type="number" min={0} value={row.redCards} disabled={!row.included} onChange={(event) => updateRow(row.playerId, { redCards: Number(event.target.value) })} aria-label={`Tarjetas rojas de ${row.name}`} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <footer><span>{rows.filter((row) => row.included).length} jugadores seleccionados</span><div><button type="button" className="adminSecondaryButton" onClick={onClose}>Cancelar</button><button type="button" className="adminPrimaryButton" disabled={saving} onClick={() => void saveStats()}><FiSave /> {saving ? "Guardando..." : "Guardar planilla"}</button></div></footer>
      </section>
    </div>
  );
}
