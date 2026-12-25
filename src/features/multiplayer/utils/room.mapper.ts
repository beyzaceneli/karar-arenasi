
import type {
  PlayerProfile,
  Room,
  RoomMember,
  RoomPlayer,
  OnlineTournament,
  TournamentMember,
  OnlineTournamentOption,
} from '../types/multiplayer.types';

import type {
  ProfileRow,
  RoomRow,
  RoomMemberRow,
  RoomMemberWithProfileRow,
  TournamentRow,
  TournamentMemberRow,
  TournamentOptionRow,
} from '../types/room.database.types';


// =====================================================
// PROFILE MAPPER
// =====================================================

export function mapProfile(
  row: ProfileRow
): PlayerProfile {
  return {
    id: row.id,
    username: row.username,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


// =====================================================
// ROOM MAPPER
// =====================================================

export function mapRoom(row: RoomRow): Room {
  return {
    id: row.id,
    hostId: row.host_id,
    name: row.name,
    inviteCode: row.invite_code,
    maxPlayers: row.max_players,
    votingDuration: row.voting_duration,
    optionPermission: row.option_permission,
    visibility: row.visibility,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastActivityAt: row.last_activity_at,
    closedAt: row.closed_at,
  };
}


// =====================================================
// ROOM MEMBER MAPPER
// =====================================================

export function mapRoomMember(
  row: RoomMemberRow
): RoomMember {
  return {
    id: row.id,
    roomId: row.room_id,
    userId: row.user_id,
    isReady: row.is_ready,
    status: row.status,
    joinedAt: row.joined_at,
    lastSeenAt: row.last_seen_at,
    disconnectedAt: row.disconnected_at,
    reconnectDeadlineAt: row.reconnect_deadline_at,
    leftAt: row.left_at,
  };
}


// =====================================================
// ROOM PLAYER MAPPER
// =====================================================

export function mapRoomPlayer(
  row: RoomMemberWithProfileRow,
  hostId: string
): RoomPlayer {
  return {
    ...mapRoomMember(row),
    username: row.profile?.username ?? null,
    isHost: row.user_id === hostId,
  };
}


// =====================================================
// TOURNAMENT MAPPER
// =====================================================

export function mapTournament(
  row: TournamentRow
): OnlineTournament {
  return {
    id: row.id,
    roomId: row.room_id,
    status: row.status,
    votingDuration: row.voting_duration,
    optionPermission: row.option_permission,
    winnerOptionId: row.winner_option_id,
    totalMatches: row.total_matches,
    completedMatches: row.completed_matches,
    pauseReason: row.pause_reason,
    createdAt: row.created_at,
    startedAt: row.started_at,
    pausedAt: row.paused_at,
    pauseDeadlineAt: row.pause_deadline_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
  };
}


// =====================================================
// TOURNAMENT MEMBER MAPPER
// =====================================================

export function mapTournamentMember(
  row: TournamentMemberRow
): TournamentMember {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    roomId: row.room_id,
    userId: row.user_id,
    usernameSnapshot: row.username_snapshot,
    status: row.status,
    joinedAt: row.joined_at,
    disconnectedAt: row.disconnected_at,
    reconnectDeadlineAt: row.reconnect_deadline_at,
    removedAt: row.removed_at,
    removalReason: row.removal_reason,
  };
}


// =====================================================
// TOURNAMENT OPTION MAPPER
// =====================================================

export function mapTournamentOption(
  row: TournamentOptionRow
): OnlineTournamentOption {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    createdBy: row.created_by,
    label: row.label,
    seed: row.seed,
    createdAt: row.created_at,
  };
}
