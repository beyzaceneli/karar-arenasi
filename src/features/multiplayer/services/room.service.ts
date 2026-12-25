
import { supabase } from '../../../lib/supabase';

import type {
  PlayerProfile,
  Room,
  RoomPlayer,
  RoomDetails,
  OnlineTournament,
  TournamentMember,
  OnlineTournamentOption,
  RoomErrorCode,
  RoomServiceResult,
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

import {
  mapProfile,
  mapRoom,
  mapRoomPlayer,
  mapTournament,
  mapTournamentMember,
  mapTournamentOption,
} from '../utils/room.mapper';


// =====================================================
// DATABASE SELECT FIELDS
// =====================================================

const PROFILE_FIELDS =
  'id, username, created_at, updated_at';

const ROOM_FIELDS = `
  id,
  host_id,
  name,
  invite_code,
  max_players,
  voting_duration,
  option_permission,
  visibility,
  status,
  created_at,
  updated_at,
  last_activity_at,
  closed_at
`;

const ROOM_MEMBER_FIELDS = `
  id,
  room_id,
  user_id,
  is_ready,
  status,
  joined_at,
  last_seen_at,
  disconnected_at,
  reconnect_deadline_at,
  left_at
`;

const TOURNAMENT_FIELDS = `
  id,
  room_id,
  status,
  voting_duration,
  option_permission,
  winner_option_id,
  total_matches,
  completed_matches,
  pause_reason,
  created_at,
  started_at,
  paused_at,
  pause_deadline_at,
  completed_at,
  cancelled_at
`;

const TOURNAMENT_MEMBER_FIELDS = `
  id,
  tournament_id,
  room_id,
  user_id,
  username_snapshot,
  status,
  joined_at,
  disconnected_at,
  reconnect_deadline_at,
  removed_at,
  removal_reason
`;

const TOURNAMENT_OPTION_FIELDS = `
  id,
  tournament_id,
  created_by,
  label,
  seed,
  created_at
`;


// =====================================================
// SERVICE RESULT HELPERS
// =====================================================

function success<T>(
  data: T
): RoomServiceResult<T> {
  return {
    success: true,
    data,
    error: null,
  };
}

function failure<T>(
  code: RoomErrorCode,
  message: string
): RoomServiceResult<T> {
  return {
    success: false,
    data: null,
    error: {
      code,
      message,
    },
  };
}


// =====================================================
// ERROR HANDLING
// =====================================================

function handleServiceError<T>(
  error: unknown
): RoomServiceResult<T> {
  const errorObject =
    typeof error === 'object' && error !== null
      ? (error as Record<string, unknown>)
      : null;

  const code =
    typeof errorObject?.code === 'string'
      ? errorObject.code
      : '';

  const name =
    typeof errorObject?.name === 'string'
      ? errorObject.name
      : '';

  const message =
    typeof errorObject?.message === 'string'
      ? errorObject.message.toLowerCase()
      : '';

  if (
    code === 'PGRST301' ||
    code === 'PGRST303' ||
    code === 'session_not_found' ||
    code === 'bad_jwt' ||
    code === 'refresh_token_not_found' ||
    name === 'AuthSessionMissingError'
  ) {
    return failure(
      'UNAUTHENTICATED',
      'Oturumun geçersiz veya sona ermiş. Tekrar giriş yapmalısın.'
    );
  }

  if (code === '42501') {
    return failure(
      'PERMISSION_DENIED',
      'Bu işlemi gerçekleştirmek için yetkin yok.'
    );
  }

  if (
    code === 'over_request_rate_limit' ||
    errorObject?.status === 429
  ) {
    return failure(
      'RATE_LIMITED',
      'Çok fazla işlem yaptın. Biraz bekleyip tekrar dene.'
    );
  }

  if (
    name === 'AuthRetryableFetchError' ||
    message.includes('failed to fetch') ||
    message.includes('network error') ||
    message.includes('load failed') ||
    message.includes('networkerror')
  ) {
    return failure(
      'NETWORK_ERROR',
      'Bağlantı kurulamadı. İnternet bağlantını kontrol et.'
    );
  }

  if (code) {
    return failure(
      'DATABASE_ERROR',
      'Veritabanı işlemi tamamlanamadı. Lütfen tekrar dene.'
    );
  }

  return failure(
    'UNKNOWN_ERROR',
    'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.'
  );
}


// =====================================================
// GET AUTHENTICATED USER ID
// =====================================================

async function getAuthenticatedUserId():
  Promise<RoomServiceResult<string>> {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      return handleServiceError(error);
    }

    if (!user) {
      return failure(
        'UNAUTHENTICATED',
        'Bu işlemi gerçekleştirmek için giriş yapmalısın.'
      );
    }

    return success(user.id);
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET CURRENT PROFILE
// =====================================================

async function getCurrentProfile():
  Promise<RoomServiceResult<PlayerProfile>> {
  try {
    const authResult = await getAuthenticatedUserId();

    if (!authResult.success) {
      return authResult;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('id', authResult.data)
      .maybeSingle();

    if (error) {
      return handleServiceError(error);
    }

    if (!data) {
      return failure(
        'DATABASE_ERROR',
        'Kullanıcı profilin bulunamadı.'
      );
    }

    return success(
      mapProfile(data as ProfileRow)
    );
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET ROOM BY ID
// =====================================================

async function getRoomById(
  roomId: string
): Promise<RoomServiceResult<Room>> {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select(ROOM_FIELDS)
      .eq('id', roomId)
      .maybeSingle();

    if (error) {
      return handleServiceError(error);
    }

    if (!data) {
      return failure(
        'ROOM_NOT_FOUND',
        'Oda bulunamadı veya erişim yetkin yok.'
      );
    }

    return success(
      mapRoom(data as RoomRow)
    );
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET MY ACTIVE ROOM
// =====================================================

async function getMyActiveRoom():
  Promise<RoomServiceResult<Room | null>> {
  try {
    const authResult = await getAuthenticatedUserId();

    if (!authResult.success) {
      return authResult;
    }

    const { data, error } = await supabase
      .from('room_members')
      .select('room_id')
      .eq('user_id', authResult.data)
      .in('status', ['active', 'disconnected'])
      .maybeSingle();

    if (error) {
      return handleServiceError(error);
    }

    if (!data) {
      return success(null);
    }

    return await getRoomById(data.room_id);
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET ROOM MEMBERS
// =====================================================

async function getRoomMembers(
  roomId: string
): Promise<RoomServiceResult<RoomPlayer[]>> {
  try {
    const roomResult = await getRoomById(roomId);

    if (!roomResult.success) {
      return roomResult;
    }

    const { data, error } = await supabase
      .from('room_members')
      .select(ROOM_MEMBER_FIELDS)
      .eq('room_id', roomId)
      .in('status', ['active', 'disconnected'])
      .order('joined_at', { ascending: true });

    if (error) {
      return handleServiceError(error);
    }

    const members = (data ?? []) as RoomMemberRow[];

    if (members.length === 0) {
      return success([]);
    }

    const userIds = members.map(
      (member) => member.user_id
    );

    const {
      data: profileData,
      error: profileError,
    } = await supabase
      .from('profiles')
      .select('id, username')
      .in('id', userIds);

    if (profileError) {
      return handleServiceError(profileError);
    }

    const profiles = new Map(
      (profileData ?? []).map((profile) => [
        profile.id,
        {
          id: profile.id,
          username: profile.username,
        },
      ])
    );

    const players = members.map((member) => {
      const row: RoomMemberWithProfileRow = {
        ...member,
        profile: profiles.get(member.user_id) ?? null,
      };

      return mapRoomPlayer(
        row,
        roomResult.data.hostId
      );
    });

    return success(players);
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET CURRENT TOURNAMENT
// =====================================================

async function getCurrentTournament(
  roomId: string
): Promise<RoomServiceResult<OnlineTournament | null>> {
  try {
    const { data, error } = await supabase
      .from('tournaments')
      .select(TOURNAMENT_FIELDS)
      .eq('room_id', roomId)
      .in('status', [
        'pending',
        'playing',
        'paused',
      ])
      .maybeSingle();

    if (error) {
      return handleServiceError(error);
    }

    if (data) {
      return success(
        mapTournament(data as TournamentRow)
      );
    }

    // Aktif turnuva yoksa son tamamlanan
    // veya iptal edilen turnuvayı getir.

    const {
      data: previousTournament,
      error: previousError,
    } = await supabase
      .from('tournaments')
      .select(TOURNAMENT_FIELDS)
      .eq('room_id', roomId)
      .in('status', ['completed', 'cancelled'])
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (previousError) {
      return handleServiceError(previousError);
    }

    return success(
      previousTournament
        ? mapTournament(
            previousTournament as TournamentRow
          )
        : null
    );
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET TOURNAMENT MEMBERS
// =====================================================

async function getTournamentMembers(
  tournamentId: string
): Promise<RoomServiceResult<TournamentMember[]>> {
  try {
    const { data, error } = await supabase
      .from('tournament_members')
      .select(TOURNAMENT_MEMBER_FIELDS)
      .eq('tournament_id', tournamentId)
      .order('joined_at', { ascending: true });

    if (error) {
      return handleServiceError(error);
    }

    const members =
      (data ?? []) as TournamentMemberRow[];

    return success(
      members.map(mapTournamentMember)
    );
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET TOURNAMENT OPTIONS
// =====================================================

async function getTournamentOptions(
  tournamentId: string
): Promise<
  RoomServiceResult<OnlineTournamentOption[]>
> {
  try {
    const { data, error } = await supabase
      .from('tournament_options')
      .select(TOURNAMENT_OPTION_FIELDS)
      .eq('tournament_id', tournamentId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });

    if (error) {
      return handleServiceError(error);
    }

    const options =
      (data ?? []) as TournamentOptionRow[];

    return success(
      options.map(mapTournamentOption)
    );
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// GET ROOM DETAILS
// =====================================================

async function getRoomDetails(
  roomId: string
): Promise<RoomServiceResult<RoomDetails>> {
  try {
    const roomResult = await getRoomById(roomId);

    if (!roomResult.success) {
      return roomResult;
    }

    const [
      membersResult,
      tournamentResult,
    ] = await Promise.all([
      getRoomMembers(roomId),
      getCurrentTournament(roomId),
    ]);

    if (!membersResult.success) {
      return membersResult;
    }

    if (!tournamentResult.success) {
      return tournamentResult;
    }

    let options: OnlineTournamentOption[] = [];

    if (tournamentResult.data) {
      const optionsResult =
        await getTournamentOptions(
          tournamentResult.data.id
        );

      if (!optionsResult.success) {
        return optionsResult;
      }

      options = optionsResult.data;
    }

    return success({
      room: roomResult.data,
      players: membersResult.data.map((player) => ({
        ...player,
        isHost:
          player.userId === roomResult.data.hostId,
      })),
      currentTournament: tournamentResult.data,
      options,
    });
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// ROOM SERVICE
// =====================================================

export const roomService = {
  getCurrentProfile,
  getRoomById,
  getMyActiveRoom,
  getRoomMembers,
  getCurrentTournament,
  getTournamentMembers,
  getTournamentOptions,
  getRoomDetails,
};
