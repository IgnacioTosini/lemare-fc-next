import { memo, useState } from 'react';
import Image from 'next/image';
import { FiEdit2, FiLoader, FiTrash2, FiUserCheck, FiUserX } from 'react-icons/fi';
import { Player } from '../../types';
import { Position } from '../../types/positions';
import { usePlayerContext } from '../../context/playerStore';
import 'react-toastify/dist/ReactToastify.css';
import './_rowPlayerCard.scss';

type RowPlayerCardProps = {
    player: Player;
};

type PendingAction = 'status' | 'delete' | null;

export const RowPlayerCard = memo(({ player }: RowPlayerCardProps) => {
    const { handleEdit, handleDesactivate, handleDelete } = usePlayerContext();
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);

    const getPositionColor = (position?: Position) => {
        const normalizedPosition = position?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        switch (normalizedPosition) {
            case "admin":
                return "position-admin";
            case "arquero":
                return "position-arquero";
            case "defensor":
                return "position-defensor";
            case "mediocampista":
                return "position-mediocampista";
            case "delantero":
                return "position-delantero";
            case "cuerpo tecnico":
                return "position-staff";
            default:
                return "position-default";
        }
    };

    return (
        <tr className={!player.active ? 'inactivePlayerRow' : ''}>
            <td data-label="ID"><span className="playerId">#{player.id}</span></td>
            <td data-label="Imagen"><Image src={player.images?.[0]?.url || '/siluetaJugador.jpg'} className='playerImage' alt={player.name} width={44} height={44} sizes="44px" /></td>
            <td data-label="Nombre"><strong className="playerName">{player.name}</strong></td>
            <td data-label="Número">{player.number || '-'}</td>
            <td data-label="Posición"><span className={`positionBadge ${getPositionColor(player.position!)}`}>{player.position ?? 'Sin posición'}</span></td>
            <td data-label="País">{player.country ?? '-'}</td>
            <td data-label="Edad">{player.age ?? '-'}</td>
            <td data-label="Estado"><span className={`playerStatusBadge ${player.active ? 'active' : 'inactive'}`}><span />{player.active ? 'Activo' : 'Inactivo'}</span></td>
            <td data-label="Acciones">
                <div className="playerRowActions">
                    <button className="editAction" type="button" onClick={() => handleEdit(player)} title="Editar jugador" aria-label={`Editar a ${player.name}`}><FiEdit2 /></button>
                    <button className="statusAction" type="button" disabled={pendingAction !== null} onClick={async () => { setPendingAction('status'); await handleDesactivate(player.id, !player.active); setPendingAction(null); }} title={player.active ? 'Desactivar jugador' : 'Activar jugador'} aria-label={`${player.active ? 'Desactivar' : 'Activar'} a ${player.name}`}>{pendingAction === 'status' ? <FiLoader className="spin" /> : player.active ? <FiUserX /> : <FiUserCheck />}</button>
                    <button className="deleteAction" type="button" disabled={pendingAction !== null} onClick={async () => { if (!window.confirm(`¿Eliminar definitivamente a ${player.name}?`)) return; setPendingAction('delete'); await handleDelete(player.id); setPendingAction(null); }} title="Eliminar jugador" aria-label={`Eliminar a ${player.name}`}>{pendingAction === 'delete' ? <FiLoader className="spin" /> : <FiTrash2 />}</button>
                </div>
            </td>
        </tr>
    );
});

RowPlayerCard.displayName = 'RowPlayerCard';
