import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import { CustomListSocialMedia } from '../../components/CustomListSocialMedia/CustomListSocialMedia';
import { PlayerCard } from '../../components/PlayerCard/PlayerCard';
import { Player } from '../../types';
import { Position } from '../../types/positions';
import './_playerPage.scss';

type PlayerPageProps = {
    player: Player;
};

const formatHeight = (height: number | null) => height ? `${height.toFixed(2)} m` : 'Sin dato';

export const PlayerPage = ({ player }: PlayerPageProps) => {
    const hasDorsal = player.position !== Position.CUERPO_TECNICO && player.number !== null;
    const stats = [
        { label: 'Partidos', value: player.stats?.matchesPlayed ?? 0 },
        { label: 'Goles', value: player.stats?.goals ?? 0 },
        { label: 'Asistencias', value: player.stats?.assists ?? 0 },
        { label: 'Minutos', value: player.stats?.minutesPlayed ?? 0 },
        { label: 'Amarillas', value: player.stats?.yellowCards ?? 0 },
        { label: 'Rojas', value: player.stats?.redCards ?? 0 },
    ];

    return (
        <section className="playerPage">
            <div className="playerPageInner">
                <Link className="playerBackLink" href="/plantel">
                    <FiArrowLeft />
                    <span>Volver al plantel</span>
                </Link>

                <header className="playerProfileHeader">
                    <div className="playerProfileIdentity">
                        <div className="playerProfileEyebrow">
                            <span>Primer equipo</span>
                            <span>{player.position || 'Integrante'}</span>
                        </div>
                        <h1>{player.name}</h1>
                    </div>
                    {hasDorsal && (
                        <div className="playerProfileNumber" aria-label={`Dorsal ${player.number}`}>
                            <span>Dorsal</span>
                            <strong>{player.number}</strong>
                        </div>
                    )}
                </header>

                <div className="playerProfileLayout">
                    <aside className="playerMediaColumn" aria-label={`Multimedia de ${player.name}`}>
                        <PlayerCard player={player} mediaOnly priority />
                        {player.socialMedia.length > 0 && (
                            <div className="playerSocial">
                                <span>Redes</span>
                                <CustomListSocialMedia socialMedia={player.socialMedia} />
                            </div>
                        )}
                    </aside>

                    <div className="playerProfileContent">
                        <section className="playerBiography">
                            <span className="playerSectionEyebrow">Perfil</span>
                            <h2>Dentro y fuera de la cancha</h2>
                            <p>{player.description || 'Este integrante todavía no tiene una biografía publicada.'}</p>
                        </section>

                        <dl className="playerFacts">
                            <div>
                                <dt>País</dt>
                                <dd>{player.country || 'Sin dato'}</dd>
                            </div>
                            <div>
                                <dt>Edad</dt>
                                <dd>{player.age !== null ? `${player.age} años` : 'Sin dato'}</dd>
                            </div>
                            <div>
                                <dt>Altura</dt>
                                <dd>{formatHeight(player.height)}</dd>
                            </div>
                        </dl>

                        {player.position !== Position.CUERPO_TECNICO && (
                            <section className="playerStatsSection">
                                <header>
                                    <div>
                                        <span className="playerSectionEyebrow">Rendimiento</span>
                                        <h2>Estadísticas</h2>
                                    </div>
                                    <p>Registro acumulado con Lemare FC</p>
                                </header>
                                <dl className="playerStatsGrid">
                                    {stats.map((stat) => (
                                        <div key={stat.label} className="playerStat">
                                            <dd>{stat.value}</dd>
                                            <dt>{stat.label}</dt>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};
