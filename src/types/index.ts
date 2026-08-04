import { Position } from "./positions";
import { SocialMediaType } from "./socialMedia";

/* ============================
 * API (lo que viene del backend)
 * ============================ */

export type ApiResponse<T> = {
    message: string;
    data: T;
    status?: string;
};

export type PlayerImage = {
    id: number;
    url: string;
    publicId: string;
    format?: string;
    width?: number;
    height?: number;
};

export type PlayerStats = {
    goals: number;
    assists: number;
    matchesPlayed: number;
    yellowCards: number;
    redCards: number;
    minutesPlayed: number;
};

export type PlayerVideo = {
    id: number;
    videoUrl: string;
    posterUrl: string | null;
    publicId: string;
    format?: string;
    width?: number;
    height?: number;
    duration?: number;
};

export type TeamPlayerStats = PlayerStats & {
    playerId: number;
    name: string;
    number: number | null;
};

export type SocialMedia = {
    id?: number;
    typeOfSocialMedia: SocialMediaType;
    url: string;
};

export type SocialMediaPayload = {
    typeOfSocialMedia: SocialMediaType;
    url: string | string[];
};

export type Player = {
    id: number;
    name: string;
    createdAt: string;
    updatedAt: string;
    images: PlayerImage[];
    presentationVideo: PlayerVideo | null;
    number: number | null;
    birthDate: string | null;
    age: number | null;
    country: string | null;
    height: number | null;
    position: Position | null;
    description: string | null;
    stats: PlayerStats;
    socialMedia: SocialMedia[];
    active: boolean;
};

export type AlbumStickerPlayer = Pick<Player, 'id' | 'name' | 'number' | 'position' | 'active'>;

export type AlbumSticker = {
    id: number;
    title: string | null;
    edition: string;
    imageUrl: string;
    publicId: string;
    format?: string;
    width?: number;
    height?: number;
    active: boolean;
    sortOrder: number;
    playerId: number;
    player: AlbumStickerPlayer;
    createdAt: string;
    updatedAt: string;
};

export type AlbumStickerInput = {
    playerId: number;
    title?: string | null;
    edition: string;
    active: boolean;
    sortOrder: number;
};

export type PlayerInput = {
    name: string;
    number: number;
    birthDate: string;
    country: string;
    height: number;
    position: Position;
    description?: string | null;
    active?: boolean;
    socialMedia: Array<{
        typeOfSocialMedia: SocialMediaType;
        url: string;
    }>;
};

export type ActionResult<T> =
    | { success: true; data: T }
    | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export type Video = {
    id: string;
    creator: string;
    url: string;
    thumbnail: string;
    title: string;
    date: string;
    type: string;
    duration: string;
    isShort: boolean;
}

export type MatchLocation = 'HOME' | 'AWAY' | 'NEUTRAL';
export type MatchStatus = 'SCHEDULED' | 'PLAYED' | 'CANCELLED';

export type PlayerMatchStat = {
    id: number;
    playerId: number;
    matchId: number;
    goals: number;
    assists: number;
    yellowCards: number;
    redCards: number;
    minutesPlayed: number | null;
    started: boolean;
    played: boolean;
    player?: Pick<Player, 'id' | 'name' | 'number'>;
};

export type Match = {
    id: number;
    opponentName: string;
    date: string;
    location: MatchLocation;
    status: MatchStatus;
    goalsFor: number | null;
    goalsAgainst: number | null;
    notes: string | null;
    playerStats: PlayerMatchStat[];
    createdAt: string;
    updatedAt: string;
};

export type MatchInput = Omit<Match, 'id' | 'playerStats' | 'createdAt' | 'updatedAt'>;

export type TournamentTableEntry = {
    position: number;
    teamName: string;
    matchesPlayed: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
};

export type TournamentTable = {
    entries: TournamentTableEntry[];
};

export type MainTeamMatchInfo = {
    date: string;
    time: string;
    opponent: string;
    location: string;
};
