
import type {
  VotingDuration,
  OptionPermission,
  RoomVisibility,
  RoomStatus,
  RoomMemberStatus,
  TournamentStatus,
  TournamentMemberStatus,
  TournamentPauseReason,
  TournamentMemberRemovalReason,
} from './multiplayer.types';


// =====================================================
// PROFILES TABLE
// =====================================================

export interface ProfileRow {
  id: string;
  username: string;
  created_at: string;
  updated_at: string;
}


// =====================================================
// ROOMS TABLE
// =====================================================

export interface RoomRow {
  id: string;
  host_id: string;
  name: string;
  invite_code: string;
  max_players: number;
  voting_duration: VotingDuration;
  option_permission: OptionPermission;
  visibility: RoomVisibility;
  status: RoomStatus;
  created_at: string;
  updated_at: string;
  last_activity_at: string;
  closed_at: string | null;
}


// =====================================================
// ROOM MEMBERS TABLE
// =====================================================

export interface RoomMemberRow {
  id: string;
  room_id: string;
  user_id: string;
  is_ready: boolean;
  status: RoomMemberStatus;
  joined_at: string;
  last_seen_at: string;
  disconnected_at: string | null;
  reconnect_deadline_at: string | null;
  left_at: string | null;
}


// =====================================================
// ROOM MEMBER WITH PROFILE
// =====================================================

export interface RoomMemberWithProfileRow
  extends RoomMemberRow {
  profile: Pick<ProfileRow, 'id' | 'username'> | null;
}


// =====================================================
// TOURNAMENTS TABLE
// =====================================================

export interface TournamentRow {
  id: string;
  room_id: string;
  status: TournamentStatus;
  voting_duration: VotingDuration;
  option_permission: OptionPermission;
  winner_option_id: string | null;
  total_matches: number;
  completed_matches: number;
  pause_reason: TournamentPauseReason | null;
  created_at: string;
  started_at: string | null;
  paused_at: string | null;
  pause_deadline_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
}


// =====================================================
// TOURNAMENT MEMBERS TABLE
// =====================================================

export interface TournamentMemberRow {
  id: string;
  tournament_id: string;
  room_id: string;
  user_id: string;
  username_snapshot: string;
  status: TournamentMemberStatus;
  joined_at: string;
  disconnected_at: string | null;
  reconnect_deadline_at: string | null;
  removed_at: string | null;
  removal_reason: TournamentMemberRemovalReason | null;
}


// =====================================================
// TOURNAMENT OPTIONS TABLE
// =====================================================

export interface TournamentOptionRow {
  id: string;
  tournament_id: string;
  created_by: string;
  label: string;
  seed: number | null;
  created_at: string;
}
