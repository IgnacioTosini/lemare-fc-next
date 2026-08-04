"use client";

import { logoutAdminAction } from "@/actions/authActions";
import { getMatchesAction } from "@/actions/matchActions";
import { MatchesCalendar } from "@/components/MatchesCalendar/MatchesCalendar";
import { TablePlayers } from "@/components/TablePlayers/TablePlayers";
import { usePlayerContext } from "@/context/playerStore";
import { subscribeToSiteDataChanges } from "@/lib/siteDataSync";
import type { AlbumSticker, Match } from "@/types";
import { formatTeamDate } from "@/utils/matches";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { FiActivity, FiBarChart2, FiBookOpen, FiCalendar, FiCheckCircle, FiClock, FiHome, FiLogOut, FiUsers } from "react-icons/fi";
import { AdminAlbumPanel } from "./AdminAlbumPanel";
import { AdminMatchesPanel } from "./AdminMatchesPanel";
import { AdminStatsPanel } from "./AdminStatsPanel";
import "./_adminDashboard.scss";

type AdminView = "overview" | "players" | "matches" | "stats" | "album";

const viewLabels: Record<AdminView, { title: string; description: string }> = {
  overview: { title: "Resumen", description: "Estado general del plantel y los próximos partidos." },
  players: { title: "Plantel", description: "Alta, edición y estado de jugadores y cuerpo técnico." },
  matches: { title: "Partidos", description: "Agenda, resultados y estadísticas de cada encuentro." },
  stats: { title: "Estadísticas", description: "Rendimiento del plantel por mes, año o período completo." },
  album: { title: "Álbum", description: "Carga, asignación y publicación de las figuritas del plantel." },
};

function formatMatchDate(value: string) {
  return formatTeamDate(value, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

type AdminDashboardProps = {
  nowIso: string;
  initialMatches: Match[];
  initialMatchesError: string | null;
  initialStickers: AlbumSticker[];
  initialStickersError: string | null;
};

export function AdminDashboard({ nowIso, initialMatches, initialMatchesError, initialStickers, initialStickersError }: AdminDashboardProps) {
  const router = useRouter();
  const { players, isLoading: playersLoading } = usePlayerContext();
  const [view, setView] = useState<AdminView>("overview");
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState<string | null>(initialMatchesError);
  const [loggingOut, startLogout] = useTransition();

  const loadMatches = useCallback(async () => {
    setMatchesLoading(true);
    const result = await getMatchesAction();
    if (result.success) {
      setMatches(result.data);
      setMatchesError(null);
    } else {
      setMatchesError(result.error);
    }
    setMatchesLoading(false);
  }, []);

  useEffect(() => subscribeToSiteDataChanges((change, source) => {
    if (source === "broadcast" && (change.scope === "matches" || change.scope === "stats")) {
      void loadMatches();
    }
  }), [loadMatches]);

  const metrics = useMemo(() => {
    const now = new Date(nowIso);
    const played = matches.filter((match) => match.status === "PLAYED");
    const nextMatch = [...matches]
      .filter((match) => match.status === "SCHEDULED" && new Date(match.date) >= now)
      .sort((a, b) => +new Date(a.date) - +new Date(b.date))[0];
    return {
      activePlayers: players.filter((player) => player.active).length,
      scheduledMatches: matches.filter((match) => match.status === "SCHEDULED").length,
      playedMatches: played.length,
      goals: played.reduce((total, match) => total + (match.goalsFor ?? 0), 0),
      nextMatch,
    };
  }, [matches, nowIso, players]);

  const handleLogout = () => {
    startLogout(async () => {
      await logoutAdminAction();
      router.refresh();
    });
  };

  const navigation: Array<{ id: AdminView; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Resumen", icon: <FiHome /> },
    { id: "players", label: "Plantel", icon: <FiUsers /> },
    { id: "matches", label: "Partidos", icon: <FiCalendar /> },
    { id: "album", label: "Álbum", icon: <FiBookOpen /> },
    { id: "stats", label: "Estadísticas", icon: <FiBarChart2 /> },
  ];

  return (
    <div className="adminDashboard">
      <aside className="adminSidebar">
        <div className="adminBrand">
          <span className="adminBrandMark">LF</span>
          <div><strong>Lemare FC</strong><span>Administración</span></div>
        </div>
        <nav aria-label="Secciones de administración">
          {navigation.map((item) => (
            <button key={item.id} type="button" className={view === item.id ? "active" : ""} onClick={() => setView(item.id)}>
              {item.icon}<span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button className="adminLogout" type="button" onClick={handleLogout} disabled={loggingOut}>
          <FiLogOut /><span>{loggingOut ? "Saliendo..." : "Cerrar sesión"}</span>
        </button>
      </aside>

      <section className="adminWorkspace">
        <header className="adminWorkspaceHeader">
          <div><p className="adminEyebrow">Panel de control</p><h1>{viewLabels[view].title}</h1><p>{viewLabels[view].description}</p></div>
          <span className="adminStatus"><span /> Base conectada</span>
        </header>

        {view === "overview" && (
          <div className="adminOverview">
            <section className="adminMetrics" aria-label="Indicadores generales">
              <article><FiUsers /><div><span>Plantel activo</span><strong>{playersLoading ? "-" : metrics.activePlayers}</strong></div></article>
              <article><FiClock /><div><span>Programados</span><strong>{matchesLoading ? "-" : metrics.scheduledMatches}</strong></div></article>
              <article><FiCheckCircle /><div><span>Jugados</span><strong>{matchesLoading ? "-" : metrics.playedMatches}</strong></div></article>
              <article><FiActivity /><div><span>Goles a favor</span><strong>{matchesLoading ? "-" : metrics.goals}</strong></div></article>
            </section>
            {matchesError && <p className="adminInlineError">{matchesError}</p>}
            {!matchesLoading && (
              <MatchesCalendar
                matches={matches}
                initialMonthIso={nowIso}
                eyebrow="Agenda general"
                title="Partidos del mes"
              />
            )}
            <section className="adminOverviewGrid">
              <div className="adminSection">
                <div className="adminSectionHeading"><div><span>Agenda</span><h2>Próximo partido</h2></div><FiCalendar /></div>
                {metrics.nextMatch ? (
                  <div className="nextMatchSummary">
                    <p>{formatMatchDate(metrics.nextMatch.date)}</p>
                    <h3>Lemare FC <span>vs</span> {metrics.nextMatch.opponentName}</h3>
                    <span>{metrics.nextMatch.location === "HOME" ? "Local" : metrics.nextMatch.location === "AWAY" ? "Visitante" : "Cancha neutral"}</span>
                    <button type="button" onClick={() => setView("matches")}>Gestionar partido</button>
                  </div>
                ) : <div className="adminEmptyState"><FiCalendar /><p>No hay un próximo partido programado.</p></div>}
              </div>
              <div className="adminSection">
                <div className="adminSectionHeading"><div><span>Actividad</span><h2>Últimos resultados</h2></div></div>
                <div className="recentMatches">
                  {matches.filter((match) => match.status === "PLAYED").slice(0, 4).map((match) => (
                    <div key={match.id}><span>{formatTeamDate(match.date, { day: "2-digit", month: "2-digit", year: "numeric" })}</span><strong>{match.opponentName}</strong><b>{match.goalsFor ?? 0} - {match.goalsAgainst ?? 0}</b></div>
                  ))}
                  {!matchesLoading && matches.every((match) => match.status !== "PLAYED") && <div className="adminEmptyState"><p>Todavía no hay resultados cargados.</p></div>}
                </div>
              </div>
            </section>
          </div>
        )}
        {view === "players" && <TablePlayers />}
        {view === "matches" && <AdminMatchesPanel matches={matches} loading={matchesLoading} onRefresh={loadMatches} players={players} nowIso={nowIso} />}
        {view === "album" && <AdminAlbumPanel players={players} initialStickers={initialStickers} initialError={initialStickersError} />}
        {view === "stats" && <AdminStatsPanel matches={matches} />}
      </section>
    </div>
  );
}
