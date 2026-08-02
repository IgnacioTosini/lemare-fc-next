"use client";

import React, { createContext, useState, useContext, useCallback } from 'react';
import { Player } from '../types';
import { deletePlayerAction, getPlayersAction, setPlayerActiveAction } from '../actions/playerActions';
import { publishSiteDataChange } from '../lib/siteDataSync';
import { toast } from 'react-toastify';

type PlayerContextProps = {
    players: Player[];
    error: string | null;
    editingPlayer: Player | null;
    openMenuId: number | null;
    isLoading: boolean;
    setIsLoading: (loading: boolean) => void;
    handleEdit: (player: Player | null) => void;
    handleDesactivate: (playerId: number, active: boolean) => Promise<void>;
    handleDelete: (playerId: number) => Promise<void>;
    handleToggleMenu: (playerId: number | null) => void;
    handleUpsertPlayer: (player: Player) => void;
    refreshPlayers: (options?: { silent?: boolean }) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextProps | undefined>(undefined);

type PlayerProviderProps = {
    children: React.ReactNode;
    initialPlayers?: Player[];
    initialError?: string | null;
};

export const PlayerProvider: React.FC<PlayerProviderProps> = ({ children, initialPlayers = [], initialError = null }) => {
    const [players, setPlayers] = useState<Player[]>(initialPlayers);
    const [error, setError] = useState<string | null>(initialError);
    const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const handleEdit = (player: Player | null) => {
        setEditingPlayer(player);
    };

    const handleUpsertPlayer = (savedPlayer: Player) => {
        setPlayers((prev) => {
            const exists = prev.some(p => p.id === savedPlayer.id);
            if (exists) return prev.map(p => (p.id === savedPlayer.id ? savedPlayer : p));
            return [...prev, savedPlayer];
        });
    };

    const handleDesactivate = async (playerId: number, active: boolean) => {
        setIsLoading(true);
        try {
            const result = await setPlayerActiveAction(playerId, active);
            if (!result.success) throw new Error(result.error);
            setOpenMenuId(null);
            if (active) {
                toast.success('Jugador restaurado correctamente.');
            } else {
                toast.success('Jugador desactivado correctamente.');
            }
            handleUpsertPlayer(result.data);
            publishSiteDataChange('players');
        } catch (error) {
            console.error('Error eliminando jugador:', error);
            toast.error('Ocurrió un error al eliminar el jugador.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (playerId: number) => {
        setIsLoading(true);
        try {
            const result = await deletePlayerAction(playerId);
            if (!result.success) throw new Error(result.error);
            setOpenMenuId(null);
            setPlayers((prev) => prev.filter(p => p.id !== playerId));
            publishSiteDataChange('players');
            toast.success('Jugador eliminado correctamente.');

        } catch (error) {
            console.error('Error eliminando jugador:', error);
            toast.error('Ocurrió un error al eliminar el jugador.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleMenu = (playerId: number | null) => {
        setOpenMenuId((prevId) => (prevId === playerId ? null : playerId));
    };

    const refreshPlayers = useCallback(async (options?: { silent?: boolean }) => {
        try {
            if (!options?.silent) setIsLoading(true);
            const result = await getPlayersAction();
            if (!result.success) throw new Error(result.error);
            setPlayers(result.data);
            setError(null);
        } catch (err) {
            console.error('Error refreshing players:', err);
            setError('Error refreshing players');
        } finally {
            if (!options?.silent) setIsLoading(false);
        }
    }, []);

    return (
        <PlayerContext.Provider
            value={{
                players,
                error,
                editingPlayer,
                openMenuId,
                isLoading,
                setIsLoading,
                handleEdit,
                    handleDesactivate,
                    handleDelete,
                    handleUpsertPlayer,
                handleToggleMenu,
                refreshPlayers,
            }}
        >
            {children}
        </PlayerContext.Provider>
    );
};

export const usePlayerContext = () => {
    const context = useContext(PlayerContext);
    if (!context) {
        throw new Error('usePlayerContext must be used within a PlayerProvider');
    }
    return context;
};
