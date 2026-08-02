"use client";

import { getTeamStatsAction } from "@/actions/matchActions";
import type { Match, TeamPlayerStats } from "@/types";
import { useEffect, useMemo, useState } from "react";
import { FiAward, FiFilter, FiTarget } from "react-icons/fi";

type Props = { matches: Match[] };

function buildRange(year: string, month: string) {
  if (!year) return undefined;
  const from = new Date(Date.UTC(Number(year), month ? Number(month) - 1 : 0, 1));
  const to = month
    ? new Date(Date.UTC(Number(year), Number(month), 1) - 1)
    : new Date(Date.UTC(Number(year) + 1, 0, 1) - 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function AdminStatsPanel({ matches }: Props) {
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState("");
  const [stats, setStats] = useState<TeamPlayerStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const values = new Set([Number(currentYear), ...matches.map((match) => new Date(match.date).getFullYear())]);
    return [...values].sort((a, b) => b - a);
  }, [currentYear, matches]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const result = await getTeamStatsAction(buildRange(year, month));
      if (!active) return;
      if (result.success) {
        setStats(result.data);
        setError(null);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [month, year]);

  const totals = stats.reduce((value, player) => ({ goals: value.goals + player.goals, assists: value.assists + player.assists, matches: Math.max(value.matches, player.matchesPlayed) }), { goals: 0, assists: 0, matches: 0 });

  return (
    <section className="adminDataSection">
      <div className="statsFilters">
        <FiFilter />
        <label>Año<select value={year} onChange={(event) => setYear(event.target.value)}><option value="">Histórico</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Mes<select value={month} onChange={(event) => setMonth(event.target.value)} disabled={!year}><option value="">Todo el año</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2020, index, 1).toLocaleDateString("es-AR", { month: "long" })}</option>)}</select></label>
      </div>

      <div className="statsSummary">
        <div><FiTarget /><span>Goles registrados</span><strong>{loading ? "-" : totals.goals}</strong></div>
        <div><FiAward /><span>Asistencias</span><strong>{loading ? "-" : totals.assists}</strong></div>
        <div><FiTarget /><span>Mayor goleador</span><strong>{loading ? "-" : stats[0]?.name ?? "Sin datos"}</strong></div>
      </div>

      {error && <p className="adminInlineError">{error}</p>}
      <div className="adminTableWrap">
        <table className="adminTable rankingTable">
          <thead><tr><th>#</th><th>Jugador</th><th>PJ</th><th>Min</th><th>Goles</th><th>Asist.</th><th>TA</th><th>TR</th></tr></thead>
          <tbody>
            {stats.map((player, index) => <tr key={player.playerId}><td data-label="Posición"><span className="rankNumber">{index + 1}</span></td><td data-label="Jugador"><strong>{player.number ? `#${player.number} ` : ""}{player.name}</strong></td><td data-label="Partidos">{player.matchesPlayed}</td><td data-label="Minutos">{player.minutesPlayed}</td><td data-label="Goles"><b>{player.goals}</b></td><td data-label="Asistencias">{player.assists}</td><td data-label="Amarillas">{player.yellowCards}</td><td data-label="Rojas">{player.redCards}</td></tr>)}
            {!loading && stats.length === 0 && <tr><td colSpan={8} className="adminTableEmpty">No hay estadísticas para el período seleccionado.</td></tr>}
            {loading && <tr><td colSpan={8} className="adminTableEmpty">Calculando estadísticas...</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
