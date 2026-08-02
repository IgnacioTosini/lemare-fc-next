"use client";

import Image from 'next/image';
import { useMemo, useRef, useState } from 'react';
import { FiCalendar, FiChevronDown, FiClock, FiMapPin, FiUsers, FiX } from 'react-icons/fi';
import { Match, MatchStatus, PlayerMatchStat } from '../../types';
import { MatchesCalendar } from '../../components/MatchesCalendar/MatchesCalendar';
import { capitalizeLabel, formatTeamDate, getMatchOutcome, MATCH_LOCATION_LABELS, MATCH_STATUS_LABELS } from '../../utils/matches';
import { usePartidosPageAnimations } from './PartidosPage.animations';
import './_partidosPage.scss';

const monthOptions = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: formatTeamDate(new Date(Date.UTC(2020, index, 1)), { month: 'long' }, 'UTC'),
}));

type MatchFilter = 'ALL' | MatchStatus;

type PartidosPageProps = {
    initialMatches: Match[];
    loadError: string | null;
    nowIso: string;
};

function datePart(date: Date, options: Intl.DateTimeFormatOptions) {
    return formatTeamDate(date, options);
}

function getMatchTeams(match: Match) {
    const lemareIsHome = match.location !== 'AWAY';
    return {
        homeName: lemareIsHome ? 'Lemare FC' : match.opponentName,
        awayName: lemareIsHome ? match.opponentName : 'Lemare FC',
        homeIsLemare: lemareIsHome,
        awayIsLemare: !lemareIsHome,
        homeGoals: match.status === 'PLAYED' ? (lemareIsHome ? match.goalsFor : match.goalsAgainst) ?? 0 : null,
        awayGoals: match.status === 'PLAYED' ? (lemareIsHome ? match.goalsAgainst : match.goalsFor) ?? 0 : null,
    };
}

function opponentInitials(name: string) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

function TeamIdentity({ name, isLemare, side }: { name: string; isLemare: boolean; side: 'Local' | 'Visitante' }) {
    return (
        <div className="matchTeam">
            <div className={`matchTeamMark ${isLemare ? 'lemareMark' : ''}`}>
                {isLemare ? (
                    <Image src="/escudoDelLemareFC.webp" alt="Escudo de Lemare FC" width={56} height={56} />
                ) : (
                    <span>{opponentInitials(name)}</span>
                )}
            </div>
            <div>
                <small>{side}</small>
                <strong>{name}</strong>
            </div>
        </div>
    );
}

function participationLabel(stat: PlayerMatchStat) {
    if (!stat.played) return 'No ingresó';
    return stat.started ? 'Titular' : 'Suplente';
}

function MatchDetails({ match }: { match: Match }) {
    const playedStats = match.playerStats.filter((stat) => stat.played);

    return (
        <div className="matchDetailsPanel">
            {match.notes && (
                <section className="matchNotes">
                    <span>Notas del encuentro</span>
                    <p>{match.notes}</p>
                </section>
            )}

            <section className="matchSquad">
                <header>
                    <div>
                        <FiUsers />
                        <div><span>Planilla</span><h3>Participación del plantel</h3></div>
                    </div>
                    <p>{playedStats.length} {playedStats.length === 1 ? 'jugador' : 'jugadores'} con minutos</p>
                </header>

                {match.playerStats.length > 0 ? (
                    <div className="matchStatsTable" role="table" aria-label={`Estadísticas contra ${match.opponentName}`}>
                        <div className="matchStatsHead" role="row">
                            <span>Jugador</span><span>Participación</span><span>Min.</span><span>G</span><span>A</span><span>TA</span><span>TR</span>
                        </div>
                        {match.playerStats.map((stat) => (
                            <div className="matchStatsRow" role="row" key={stat.id}>
                                <div className="matchStatPlayer" role="cell">
                                    <span>{stat.player?.number ?? '—'}</span>
                                    <strong>{stat.player?.name ?? `Jugador ${stat.playerId}`}</strong>
                                </div>
                                <span role="cell" data-label="Participación">{participationLabel(stat)}</span>
                                <span role="cell" data-label="Minutos">{stat.minutesPlayed ?? '—'}</span>
                                <span role="cell" data-label="Goles">{stat.goals}</span>
                                <span role="cell" data-label="Asistencias">{stat.assists}</span>
                                <span role="cell" data-label="Amarillas">{stat.yellowCards}</span>
                                <span role="cell" data-label="Rojas">{stat.redCards}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="matchStatsEmpty">Todavía no hay una planilla individual cargada para este encuentro.</p>
                )}
            </section>
        </div>
    );
}

function MatchItem({ match }: { match: Match }) {
    const date = new Date(match.date);
    const teams = getMatchTeams(match);
    const result = getMatchOutcome(match);

    return (
        <details className="matchItem">
            <summary>
                <time className="matchItemDate" dateTime={match.date}>
                    <strong>{datePart(date, { day: '2-digit' })}</strong>
                    <span>{datePart(date, { month: 'short' }).replace('.', '')}</span>
                    <small>{datePart(date, { year: 'numeric' })}</small>
                </time>

                <div className="matchItemMeta">
                    <span className={`matchStatus status-${match.status.toLowerCase()}`}>{MATCH_STATUS_LABELS[match.status]}</span>
                    {result && <span className={`matchOutcome outcome-${result.tone}`}>{result.label}</span>}
                    <span><FiClock /> {datePart(date, { hour: '2-digit', minute: '2-digit' })} hs</span>
                    <span><FiMapPin /> {MATCH_LOCATION_LABELS[match.location]}</span>
                </div>

                <div className="matchItemTeams">
                    <strong className={teams.homeIsLemare ? 'lemareTeamName' : ''}>{teams.homeName}</strong>
                    <div className="matchItemScore">
                        {match.status === 'PLAYED' ? (
                            <><b>{teams.homeGoals}</b><span>—</span><b>{teams.awayGoals}</b></>
                        ) : (
                            <span>{match.status === 'CANCELLED' ? '—' : 'vs'}</span>
                        )}
                    </div>
                    <strong className={teams.awayIsLemare ? 'lemareTeamName' : ''}>{teams.awayName}</strong>
                </div>

                <span className="matchExpand" aria-hidden="true"><FiChevronDown /></span>
            </summary>
            <MatchDetails match={match} />
        </details>
    );
}

export const PartidosPage = ({ initialMatches, loadError, nowIso }: PartidosPageProps) => {
    const pageRef = useRef<HTMLElement | null>(null);
    const [status, setStatus] = useState<MatchFilter>('ALL');
    const [year, setYear] = useState('');
    const [month, setMonth] = useState('');

    const years = useMemo(() => (
        [...new Set(initialMatches.map((match) => datePart(new Date(match.date), { year: 'numeric' })))]
            .sort((a, b) => Number(b) - Number(a))
    ), [initialMatches]);

    const nextMatch = useMemo(() => initialMatches
        .filter((match) => match.status === 'SCHEDULED' && match.date >= nowIso)
        .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null, [initialMatches, nowIso]);

    const playedMatches = initialMatches.filter((match) => match.status === 'PLAYED');
    const summary = playedMatches.reduce((totals, match) => {
        const goalsFor = match.goalsFor ?? 0;
        const goalsAgainst = match.goalsAgainst ?? 0;
        totals.goalsFor += goalsFor;
        totals.goalsAgainst += goalsAgainst;
        if (goalsFor > goalsAgainst) totals.wins += 1;
        else if (goalsFor < goalsAgainst) totals.losses += 1;
        else totals.draws += 1;
        return totals;
    }, { wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 });

    const filteredMatches = initialMatches.filter((match) => {
        const date = new Date(match.date);
        const matchYear = datePart(date, { year: 'numeric' });
        const matchMonth = datePart(date, { month: 'numeric' });
        return (status === 'ALL' || match.status === status)
            && (!year || matchYear === year)
            && (!month || Number(matchMonth) === Number(month));
    });

    const clearFilters = () => {
        setStatus('ALL');
        setYear('');
        setMonth('');
    };

    const filtersActive = status !== 'ALL' || Boolean(year) || Boolean(month);
    const nextTeams = nextMatch ? getMatchTeams(nextMatch) : null;
    const nextDate = nextMatch ? new Date(nextMatch.date) : null;
    const matchesKey = `${status}-${year}-${month}-${filteredMatches.map((match) => match.id).join('|')}`;
    usePartidosPageAnimations(pageRef, matchesKey);

    return (
        <section className="partidosPage" ref={pageRef}>
            <header className="matchesHero">
                <div>
                    <span>Agenda oficial</span>
                    <h1>Partidos de Lemare FC</h1>
                </div>
                <p>Próximos encuentros, resultados y rendimiento individual de cada fecha.</p>
            </header>

            {nextMatch && nextTeams && nextDate ? (
                <section className="featuredMatch" aria-labelledby="featured-match-title">
                    <header>
                        <div><span>Próxima fecha</span><h2 id="featured-match-title">El próximo desafío</h2></div>
                        <div className="featuredMatchMeta">
                            <span><FiCalendar /> {capitalizeLabel(datePart(nextDate, { weekday: 'long', day: '2-digit', month: 'long' }))}</span>
                            <span><FiClock /> {datePart(nextDate, { hour: '2-digit', minute: '2-digit' })} hs</span>
                            <span><FiMapPin /> {MATCH_LOCATION_LABELS[nextMatch.location]}</span>
                        </div>
                    </header>
                    <div className="featuredFixture">
                        <TeamIdentity name={nextTeams.homeName} isLemare={nextTeams.homeIsLemare} side="Local" />
                        <span className="featuredVersus">vs</span>
                        <TeamIdentity name={nextTeams.awayName} isLemare={nextTeams.awayIsLemare} side="Visitante" />
                    </div>
                    {nextMatch.notes && <p className="featuredNotes">{nextMatch.notes}</p>}
                </section>
            ) : (
                <section className="featuredMatch featuredMatchEmpty">
                    <FiCalendar />
                    <div><span>Próxima fecha</span><h2>Agenda por confirmar</h2><p>Publicaremos el próximo encuentro apenas esté programado.</p></div>
                </section>
            )}

            <section className="matchesSummary" aria-label="Resumen histórico">
                {[
                    ['Jugados', playedMatches.length],
                    ['Ganados', summary.wins],
                    ['Empatados', summary.draws],
                    ['Perdidos', summary.losses],
                    ['Goles a favor', summary.goalsFor],
                    ['Goles en contra', summary.goalsAgainst],
                ].map(([label, value]) => (
                    <div key={label}><strong>{value}</strong><span>{label}</span></div>
                ))}
            </section>

            <MatchesCalendar
                matches={initialMatches}
                initialMonthIso={nowIso}
                eyebrow="Agenda mensual"
                title="Partidos del mes"
            />

            <section className="matchesArchive" aria-labelledby="matches-archive-title">
                <header className="matchesArchiveHeader">
                    <div><span>Historial</span><h2 id="matches-archive-title">Todos los partidos</h2></div>
                    <p>{filteredMatches.length} {filteredMatches.length === 1 ? 'encuentro' : 'encuentros'}</p>
                </header>

                <div className="matchFilters">
                    <div className="matchStatusFilter" aria-label="Filtrar por estado">
                        {([
                            ['ALL', 'Todos'],
                            ['SCHEDULED', 'Próximos'],
                            ['PLAYED', 'Resultados'],
                            ['CANCELLED', 'Cancelados'],
                        ] as [MatchFilter, string][]).map(([value, label]) => (
                            <button key={value} type="button" className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>{label}</button>
                        ))}
                    </div>
                    <label><span>Año</span><select value={year} onChange={(event) => setYear(event.target.value)}><option value="">Todos</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
                    <label><span>Mes</span><select value={month} onChange={(event) => setMonth(event.target.value)}><option value="">Todos</option>{monthOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                    {filtersActive && <button className="clearMatchFilters" type="button" onClick={clearFilters}><FiX /><span>Limpiar</span></button>}
                </div>

                {loadError ? (
                    <div className="matchesEmpty"><strong>No pudimos cargar los partidos</strong><p>{loadError}</p></div>
                ) : filteredMatches.length > 0 ? (
                    <div className="matchesList">{filteredMatches.map((match) => <MatchItem key={match.id} match={match} />)}</div>
                ) : (
                    <div className="matchesEmpty"><strong>No hay partidos para mostrar</strong><p>Probá cambiando o limpiando los filtros seleccionados.</p></div>
                )}
            </section>
        </section>
    );
};
