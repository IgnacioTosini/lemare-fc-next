import { useMemo, useState } from 'react';
import { FiPlus, FiX } from 'react-icons/fi';
import { RowPlayerCard } from '../RowPlayerCard/RowPlayerCard';
import { ModalForm } from '../ModalForm/ModalForm';
import { usePlayerContext } from '../../context/playerStore';
import { Position } from '../../types/positions';
import './_tablePlayers.scss';

type PlayerFilters = {
    id: string;
    image: '' | 'WITH_IMAGE' | 'WITHOUT_IMAGE';
    name: string;
    number: string;
    position: string;
    country: string;
    ageMin: string;
    ageMax: string;
    active: '' | 'ACTIVE' | 'INACTIVE';
};

const initialFilters: PlayerFilters = {
    id: '',
    image: '',
    name: '',
    number: '',
    position: '',
    country: '',
    ageMin: '',
    ageMax: '',
    active: '',
};

function normalize(value: string) {
    return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export const TablePlayers = () => {
    const { players, error, editingPlayer, handleEdit } = usePlayerContext();
    const [filters, setFilters] = useState<PlayerFilters>(initialFilters);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const countries = useMemo(() => (
        [...new Set(players.map((player) => player.country).filter((country): country is string => Boolean(country)))]
            .sort((a, b) => a.localeCompare(b, 'es'))
    ), [players]);

    const filteredPlayers = useMemo(() => players.filter((player) => {
        const nameMatches = !filters.name || normalize(player.name).includes(normalize(filters.name));
        const idMatches = !filters.id || player.id === Number(filters.id);
        const imageMatches = !filters.image
            || (filters.image === 'WITH_IMAGE' ? player.images.length > 0 : player.images.length === 0);
        const numberMatches = !filters.number || player.number === Number(filters.number);
        const positionMatches = !filters.position || player.position === filters.position;
        const countryMatches = !filters.country || player.country === filters.country;
        const minAgeMatches = !filters.ageMin || (player.age !== null && player.age >= Number(filters.ageMin));
        const maxAgeMatches = !filters.ageMax || (player.age !== null && player.age <= Number(filters.ageMax));
        const activeMatches = !filters.active || (filters.active === 'ACTIVE' ? player.active : !player.active);

        return nameMatches && idMatches && imageMatches && numberMatches && positionMatches
            && countryMatches && minAgeMatches && maxAgeMatches && activeMatches;
    }), [filters, players]);

    const activeFilterCount = Object.values(filters).filter(Boolean).length;
    const updateFilter = <Key extends keyof PlayerFilters>(key: Key, value: PlayerFilters[Key]) => {
        setFilters((current) => ({ ...current, [key]: value }));
    };

    return (
        <div className='tablePlayers'>
            <section className='tablePlayersHeader'>
                <h1 className='title'>Gestión de Jugadores y Staff</h1>
                <p>Añade, edita o elimina jugadores y miembros del staff técnico.</p>
            </section>
            {error && <p className='error'>{error}</p>}

            <div className="playersTableToolbar">
                <p aria-live="polite"><strong>{filteredPlayers.length}</strong> {filteredPlayers.length === 1 ? 'integrante' : 'integrantes'}</p>
                <button className='addPlayer' type="button" onClick={() => setIsModalOpen(true)}><FiPlus /><span>Añadir integrante</span></button>
            </div>

            <div className="playersTableWrap">
                <table className='table filterablePlayerTable'>
                    <thead>
                        <tr className="tableHeadingRow">
                            <th>ID</th><th>Imagen</th><th>Nombre</th><th>Número</th><th>Posición</th><th>País</th><th>Edad</th><th>Activo</th><th className="actionsHeader">Acciones</th>
                        </tr>
                        <tr className="playerTableFilterRow">
                            <th data-label="ID"><input type="number" min={1} value={filters.id} onChange={(event) => updateFilter('id', event.target.value)} placeholder="Todos" aria-label="Filtrar por ID" /></th>
                            <th data-label="Imagen"><select value={filters.image} onChange={(event) => updateFilter('image', event.target.value as PlayerFilters['image'])} aria-label="Filtrar por imagen"><option value="">Todas</option><option value="WITH_IMAGE">Con imagen</option><option value="WITHOUT_IMAGE">Sin imagen</option></select></th>
                            <th data-label="Nombre"><input type="search" value={filters.name} onChange={(event) => updateFilter('name', event.target.value)} placeholder="Buscar" aria-label="Filtrar por nombre" /></th>
                            <th data-label="Número"><input type="number" min={0} value={filters.number} onChange={(event) => updateFilter('number', event.target.value)} placeholder="Todos" aria-label="Filtrar por número" /></th>
                            <th data-label="Posición"><select value={filters.position} onChange={(event) => updateFilter('position', event.target.value)} aria-label="Filtrar por posición"><option value="">Todas</option>{Object.values(Position).map((position) => <option key={position} value={position}>{position}</option>)}</select></th>
                            <th data-label="País"><select value={filters.country} onChange={(event) => updateFilter('country', event.target.value)} aria-label="Filtrar por país"><option value="">Todos</option>{countries.map((country) => <option key={country} value={country}>{country}</option>)}</select></th>
                            <th data-label="Edad"><div className="tableAgeFilter"><input type="number" min={0} max={120} value={filters.ageMin} onChange={(event) => updateFilter('ageMin', event.target.value)} placeholder="Mín." aria-label="Edad mínima" /><span>—</span><input type="number" min={0} max={120} value={filters.ageMax} onChange={(event) => updateFilter('ageMax', event.target.value)} placeholder="Máx." aria-label="Edad máxima" /></div></th>
                            <th data-label="Activo"><select value={filters.active} onChange={(event) => updateFilter('active', event.target.value as PlayerFilters['active'])} aria-label="Filtrar por estado"><option value="">Todos</option><option value="ACTIVE">Activos</option><option value="INACTIVE">Inactivos</option></select></th>
                            <th data-label="Acciones"><button className="clearTableFilters" type="button" disabled={activeFilterCount === 0} onClick={() => setFilters(initialFilters)} title="Limpiar filtros" aria-label="Limpiar filtros"><FiX /></button></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredPlayers.length === 0 && <tr className="playersEmptyRow"><td colSpan={9} className="playersEmptyState">No hay integrantes para mostrar.</td></tr>}
                        {filteredPlayers.map((player) => <RowPlayerCard key={player.id} player={player} />)}
                    </tbody>
                </table>
            </div>

            {isModalOpen && <ModalForm onClose={() => setIsModalOpen(false)} />}
            {editingPlayer && <ModalForm player={editingPlayer} onClose={() => handleEdit(null)} />}
        </div>
    );
};
