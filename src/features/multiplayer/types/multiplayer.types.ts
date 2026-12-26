
export type VotingDuration = 10 | 15 | 30 | 60 | 120 | null;

export type OptionPermission = 'host' | 'all';

export type RoomVisibility = 'private';

export type RoomStatus =
  | 'waiting'
  | 'playing'
  | 'completed'
  | 'closed';

export type RoomMemberStatus =
  | 'active'
  | 'disconnected'
  | 'left'
  | 'kicked';

export type TournamentStatus =
  | 'pending'
  | 'playing'
  | 'paused'
  | 'completed'
  | 'cancelled';

export type TournamentMemberStatus =
  | 'active'
  | 'disconnected'
  | 'removed';

export type TournamentPauseReason =
  | 'player_disconnected'
  | 'insufficient_players';

export type TournamentMemberRemovalReason =
  | 'disconnect_timeout'
  | 'voluntary_leave';


// =====================================================
// ROOM SETTINGS
// =====================================================

export interface RoomSettings {
  name: string;
  maxPlayers: number;
  votingDuration: VotingDuration;
  optionPermission: OptionPermission;
}

export interface CreateRoomInput extends RoomSettings {
  visibility: RoomVisibility;
}

export type RoomSettingsErrors = Partial<
  Record<keyof RoomSettings, string>
>;

export interface JoinRoomInput {
  inviteCode: string;
}


// =====================================================
// PROFILE
// =====================================================

export interface PlayerProfile {
  id: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}


// =====================================================
// ROOM
// =====================================================

export interface Room extends RoomSettings {
  id: string;
  hostId: string;
  inviteCode: string;
  visibility: RoomVisibility;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string;
  closedAt: string | null;
}


// =====================================================
// ROOM MEMBER
// =====================================================

export interface RoomMember {
  id: string;
  roomId: string;
  userId: string;
  isReady: boolean;
  status: RoomMemberStatus;
  joinedAt: string;
  lastSeenAt: string;
  disconnectedAt: string | null;
  reconnectDeadlineAt: string | null;
  leftAt: string | null;
}

export interface RoomPlayer extends RoomMember {
  username: string | null;
  isHost: boolean;
}


// =====================================================
// TOURNAMENT
// =====================================================

export interface OnlineTournament {
  id: string;
  roomId: string;
  status: TournamentStatus;
  votingDuration: VotingDuration;
  optionPermission: OptionPermission;
  winnerOptionId: string | null;
  totalMatches: number;
  completedMatches: number;
  pauseReason: TournamentPauseReason | null;
  createdAt: string;
  startedAt: string | null;
  pausedAt: string | null;
  pauseDeadlineAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
}


// =====================================================
// TOURNAMENT MEMBER
// =====================================================

export interface TournamentMember {
  id: string;
  tournamentId: string;
  roomId: string;
  userId: string;
  usernameSnapshot: string;
  status: TournamentMemberStatus;
  joinedAt: string;
  disconnectedAt: string | null;
  reconnectDeadlineAt: string | null;
  removedAt: string | null;
  removalReason: TournamentMemberRemovalReason | null;
}


// =====================================================
// TOURNAMENT OPTION
// =====================================================

export interface OnlineTournamentOption {
  id: string;
  tournamentId: string;
  createdBy: string;
  label: string;
  seed: number | null;
  createdAt: string;
}


// =====================================================
// ROOM DETAILS
// =====================================================

export interface RoomDetails {
  room: Room;
  players: RoomPlayer[];
  currentTournament: OnlineTournament | null;
  options: OnlineTournamentOption[];
}


// =====================================================
// SERVICE ERRORS
// =====================================================

export type RoomErrorCode =
  | 'UNAUTHENTICATED'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'ROOM_CLOSED'
  | 'ROOM_ALREADY_STARTED'
  | 'ROOM_KICKED'
  | 'RECONNECT_REQUIRED'
  | 'ALREADY_IN_ROOM'
  | 'INVALID_ROOM_CODE'
  | 'INVALID_ROOM_SETTINGS'
  | 'NOT_ROOM_MEMBER'
  | 'NOT_ROOM_HOST'
  | 'PLAYER_NOT_FOUND'
  | 'CANNOT_KICK_SELF'
  | 'INVALID_READY_STATUS'
  | 'CAPACITY_BELOW_PLAYER_COUNT'
  | 'TOURNAMENT_NOT_FOUND'
  | 'INVALID_OPTION'
  | 'OPTION_LIMIT'
  | 'OPTION_NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'DATABASE_ERROR'
  | 'UNKNOWN_ERROR';
export interface RoomServiceError {
  code: RoomErrorCode;
  message: string;
}

export type RoomServiceResult<T> =
  | {
      success: true;
      data: T;
      error: null;
    }
  | {
      success: false;
      data: null;
      error: RoomServiceError;
    };


// =====================================================
// ROOM MUTATION RESULT
// =====================================================

export interface RoomMutationResult {
  roomId: string;
  inviteCode: string;
}
