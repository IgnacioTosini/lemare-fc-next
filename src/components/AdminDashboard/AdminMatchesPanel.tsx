"use client";

import { deleteMatchAction } from "@/actions/matchActions";
import type { Match, Player } from "@/types";
import { publishSiteDataChange } from "@/lib/siteDataSync";
import { MatchesCalendar } from "@/components/MatchesCalendar/MatchesCalendar";
import { formatTeamDate, MATCH_LOCATION_LABELS, MATCH_STATUS_LABELS } from "@/utils/matches";
import { useMemo, useState } from "react";
import { FiBarChart2, FiEdit2, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { toast } from "react-toastify";
import { MatchFormModal } from "./MatchFormModal";
import { MatchStatsModal } from "./MatchStatsModal";

type Props = {
  matches: Match[];
  players: Player[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  nowIso: string;
};

type MatchResultFilter = "" | "WIN" | "DRAW" | "LOSS" | "PENDING";

export function AdminMatchesPanel({ matches, players, loading, onRefresh, nowIso }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [location, setLocation] = useState("");
  const [resultFilter, setResultFilter] = useState<MatchResultFilter>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [playersCount, setPlayersCount] = useState("");
  const [editingMatch, setEditingMatch] = useState<Match | null | undefined>(undefined);
  const [statsMatch, setStatsMatch] = useState<Match | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredMatches = useMemo(() => matches.filter((match) => {
    const matchDate = new Date(match.date);
    const fromMatches = !dateFrom || matchDate >= new Date(`${dateFrom}T00:00:00`);
    const toMatches = !dateTo || matchDate <= new Date(`${dateTo}T23:59:59.999`);
    const goalsFor = match.goalsFor ?? 0;
    const goalsAgainst = match.goalsAgainst ?? 0;
    const resultMatches = !resultFilter
      || (resultFilter === "PENDING" && match.status !== "PLAYED")
      || (match.status === "PLAYED" && (
        (resultFilter === "WIN" && goalsFor > goalsAgainst)
        || (resultFilter === "DRAW" && goalsFor === goalsAgainst)
        || (resultFilter === "LOSS" && goalsFor < goalsAgainst)
      ));

    return match.opponentName.toLowerCase().includes(search.trim().toLowerCase())
      && (!status || match.status === status)
      && (!location || match.location === location)
      && fromMatches
      && toMatches
      && resultMatches
      && (!playersCount || match.playerStats.length === Number(playersCount));
  }), [dateFrom, dateTo, location, matches, playersCount, resultFilter, search, status]);

  const activeFilterCount = [search, status, location, resultFilter, dateFrom, dateTo, playersCount].filter(Boolean).length;
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setLocation("");
    setResultFilter("");
    setDateFrom("");
    setDateTo("");
    setPlayersCount("");
  };

  const handleDelete = async (match: Match) => {
    if (!window.confirm(`¿Eliminar el partido contra ${match.opponentName}? También se eliminarán sus estadísticas.`)) return;
    setDeletingId(match.id);
    const result = await deleteMatchAction(match.id);
    setDeletingId(null);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Partido eliminado.");
    await onRefresh();
    publishSiteDataChange("matches");
  };

  const handleSaved = async () => {
    setEditingMatch(undefined);
    await onRefresh();
  };

  const handleStatsSaved = async () => {
    setStatsMatch(null);
    await onRefresh();
  };

  return (
    <section className="adminDataSection">
      <div className="adminMatchFilters">
        <div className="adminToolbar adminMatchToolbar">
          <p className="adminFilterResults" aria-live="polite"><strong>{filteredMatches.length}</strong> {filteredMatches.length === 1 ? "partido" : "partidos"}</p>
          <button className="adminPrimaryButton" type="button" onClick={() => setEditingMatch(null)}><FiPlus /> Nuevo partido</button>
        </div>
      </div>

      {!loading && (
        <MatchesCalendar
          matches={matches}
          initialMonthIso={nowIso}
          eyebrow="Agenda"
          title="Calendario de partidos"
          onMatchSelect={(match) => setEditingMatch(match)}
        />
      )}

      <div className="adminTableWrap">
        <table className="adminTable filterableAdminTable matchesAdminTable">
          <thead>
            <tr className="adminTableHeadingRow"><th>Fecha</th><th>Rival</th><th>Condición</th><th>Estado</th><th>Resultado</th><th>Jugadores</th><th>Acciones</th></tr>
            <tr className="matchTableFilterRow">
              <th data-label="Fecha"><div className="matchDateFilter"><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} aria-label="Fecha desde" /><span>—</span><input type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => setDateTo(event.target.value)} aria-label="Fecha hasta" /></div></th>
              <th data-label="Rival"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar" aria-label="Filtrar por rival" /></th>
              <th data-label="Condición"><select value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Filtrar por condición"><option value="">Todas</option><option value="HOME">Local</option><option value="AWAY">Visitante</option><option value="NEUTRAL">Neutral</option></select></th>
              <th data-label="Estado"><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrar por estado"><option value="">Todos</option><option value="SCHEDULED">Programados</option><option value="PLAYED">Jugados</option><option value="CANCELLED">Cancelados</option></select></th>
              <th data-label="Resultado"><select value={resultFilter} onChange={(event) => setResultFilter(event.target.value as MatchResultFilter)} aria-label="Filtrar por resultado"><option value="">Todos</option><option value="WIN">Victoria</option><option value="DRAW">Empate</option><option value="LOSS">Derrota</option><option value="PENDING">Sin resultado</option></select></th>
              <th data-label="Jugadores"><input type="number" min={0} value={playersCount} onChange={(event) => setPlayersCount(event.target.value)} placeholder="Cantidad" aria-label="Filtrar por cantidad de jugadores" /></th>
              <th data-label="Acciones"><button className="clearTableFilters" type="button" disabled={activeFilterCount === 0} onClick={clearFilters} title="Limpiar filtros" aria-label="Limpiar filtros"><FiX /></button></th>
            </tr>
          </thead>
          <tbody>
            {filteredMatches.map((match) => (
              <tr key={match.id}>
                <td data-label="Fecha"><strong>{formatTeamDate(match.date, { day: "2-digit", month: "2-digit", year: "numeric" })}</strong><span>{formatTeamDate(match.date, { hour: "2-digit", minute: "2-digit" })}</span></td>
                <td data-label="Rival">{match.opponentName}</td>
                <td data-label="Condición">{MATCH_LOCATION_LABELS[match.location]}</td>
                <td data-label="Estado"><span className={`matchStatus ${match.status.toLowerCase()}`}>{MATCH_STATUS_LABELS[match.status]}</span></td>
                <td data-label="Resultado">{match.status === "PLAYED" ? <b>{match.goalsFor ?? 0} - {match.goalsAgainst ?? 0}</b> : "-"}</td>
                <td data-label="Jugadores">{match.playerStats.length}</td>
                <td data-label="Acciones">
                  <div className="adminRowActions">
                    <button type="button" onClick={() => setStatsMatch(match)} title="Cargar estadísticas" aria-label={`Cargar estadísticas del partido contra ${match.opponentName}`}><FiBarChart2 /></button>
                    <button type="button" onClick={() => setEditingMatch(match)} title="Editar partido" aria-label={`Editar partido contra ${match.opponentName}`}><FiEdit2 /></button>
                    <button className="danger" type="button" onClick={() => void handleDelete(match)} disabled={deletingId === match.id} title="Eliminar partido" aria-label={`Eliminar partido contra ${match.opponentName}`}><FiTrash2 /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredMatches.length === 0 && <tr><td colSpan={7} className="adminTableEmpty">No hay partidos para mostrar.</td></tr>}
            {loading && <tr><td colSpan={7} className="adminTableEmpty">Cargando partidos...</td></tr>}
          </tbody>
        </table>
      </div>

      {editingMatch !== undefined && <MatchFormModal match={editingMatch} onClose={() => setEditingMatch(undefined)} onSaved={handleSaved} />}
      {statsMatch && <MatchStatsModal match={statsMatch} players={players} onClose={() => setStatsMatch(null)} onSaved={handleStatsSaved} />}
    </section>
  );
}
