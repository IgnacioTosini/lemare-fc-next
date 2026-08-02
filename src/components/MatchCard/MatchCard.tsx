import { getNextMatchAction } from '../../actions/matchActions';
import Link from 'next/link';
import { FiArrowRight, FiCalendar, FiClock, FiMapPin } from 'react-icons/fi';
import { AnimatedMatchSection } from './MatchCard.animations';
import { capitalizeLabel, formatTeamDate, MATCH_LOCATION_LABELS } from '../../utils/matches';
import './_matchCard.scss';

export const MatchCard = async () => {
    const result = await getNextMatchAction();
    const match = result.success ? result.data : null;
    const matchDate = match ? new Date(match.date) : null;

    const weekday = matchDate
        ? capitalizeLabel(formatTeamDate(matchDate, { weekday: 'long' }))
        : '';
    const day = matchDate
        ? formatTeamDate(matchDate, { day: '2-digit' })
        : '';
    const month = matchDate
        ? formatTeamDate(matchDate, { month: 'short' }).replace('.', '')
        : '';
    const time = matchDate
        ? formatTeamDate(matchDate, { hour: '2-digit', minute: '2-digit' })
        : '';

    const homeTeam = match?.location === 'AWAY' ? match.opponentName : 'Lemare FC';
    const awayTeam = match?.location === 'AWAY' ? 'Lemare FC' : match?.opponentName;

    return (
        <AnimatedMatchSection>
            <div className="nextMatchInner">
                <header className="nextMatchHeading">
                    <div><span>Agenda del equipo</span><h2 id="next-match-title">Próximo partido</h2></div>
                    <p>La próxima cita de Lemare FC.</p>
                </header>

                {match && matchDate ? (
                    <div className="nextMatchSchedule">
                        <time className="nextMatchDate" dateTime={match.date}>
                            <span className="nextMatchCalendarIcon"><FiCalendar /></span>
                            <span className="nextMatchDateCopy"><small>{weekday}</small><strong>{day}</strong><span>{month}</span></span>
                            <span className="nextMatchTime"><FiClock /> {time} hs</span>
                        </time>

                        <div className="nextMatchFixture">
                            <p><FiMapPin /> {MATCH_LOCATION_LABELS[match.location]}</p>
                            <div className="nextMatchTeams"><strong>{homeTeam}</strong><span>vs</span><strong>{awayTeam}</strong></div>
                        </div>

                        <Link className="nextMatchAction" href="/partidos"><span>Ver agenda completa</span><FiArrowRight /></Link>
                    </div>
                ) : (
                    <div className="nextMatchEmpty">
                        <div><FiCalendar /><p><strong>Próxima fecha por confirmar</strong><span>La agenda se actualizará cuando haya un nuevo partido.</span></p></div>
                        <Link className="nextMatchAction" href="/partidos"><span>Ver partidos</span><FiArrowRight /></Link>
                    </div>
                )}
            </div>
        </AnimatedMatchSection>
    );
};
