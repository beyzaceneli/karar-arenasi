
import { supabase } from '../../../lib/supabase';

import type {
  CreateRoomInput,
  RoomSettings,
  JoinRoomInput,
  RoomMutationResult,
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

import {
  validateRoomSettings,
  normalizeRoomSettings,
  normalizeRoomCode,
  validateRoomCode,
} from '../utils/room.validation';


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

  if (code === 'P0001') {
    switch (message) {
      case 'rate_limited':
        return failure('RATE_LIMITED', 'Çok fazla davet kodu denedin. Bir dakika bekle.');
      case 'invalid_option':
        return failure('INVALID_OPTION', 'Seçenek 1–50 karakter olmalı.');
      case 'option_limit':
        return failure('OPTION_LIMIT', 'En fazla 16 seçenek eklenebilir.');
      case 'option_not_found':
        return failure('OPTION_NOT_FOUND', 'Seçenek bulunamadı veya silme yetkin yok.');
      case 'unauthenticated':
        return failure('UNAUTHENTICATED', 'Bu işlem için giriş yapmalısın.');
      case 'already_in_room':
        return failure('ALREADY_IN_ROOM', 'Zaten aktif bir odadasın.');
      case 'invalid_room_settings':
        return failure('INVALID_ROOM_SETTINGS', 'Oda ayarlarını kontrol et.');
      case 'invalid_room_code':
        return failure('INVALID_ROOM_CODE', 'Geçerli bir davet kodu gir.');
      case 'room_not_found':
        return failure('ROOM_NOT_FOUND', 'Bu davet koduyla oda bulunamadı.');
      case 'room_full':
        return failure('ROOM_FULL', 'Oda dolu.');
      case 'room_closed':
        return failure('ROOM_CLOSED', 'Bu oda kapatılmış.');
      case 'room_already_started':
        return failure('ROOM_ALREADY_STARTED', 'Turnuva başlamış.');
      case 'room_kicked':
        return failure('ROOM_KICKED', 'Bu odadan çıkarıldığın için tekrar katılamazsın.');
      case 'reconnect_required':
        return failure('RECONNECT_REQUIRED', 'Mevcut odana yeniden bağlanmalısın.');
      case 'not_room_member':
        return failure('NOT_ROOM_MEMBER', 'Bu odanın aktif üyesi değilsin.');
      case 'not_room_host':
        return failure('NOT_ROOM_HOST', 'Bu işlemi yalnızca oda sahibi yapabilir.');
      case 'player_not_found':
        return failure('PLAYER_NOT_FOUND', 'Oyuncu bulunamadı.');
      case 'cannot_kick_self':
        return failure('CANNOT_KICK_SELF', 'Kendini odadan çıkaramazsın. Odadan ayrılabilirsin.');
      case 'invalid_ready_status':
        return failure('INVALID_READY_STATUS', 'Hazır olma durumu geçersiz.');
      case 'capacity_below_player_count':
        return failure('CAPACITY_BELOW_PLAYER_COUNT', 'Kapasite mevcut oyuncu sayısından az olamaz.');
      case 'tournament_not_found':
        return failure('TOURNAMENT_NOT_FOUND', 'Bekleyen turnuva bulunamadı.');
      case 'invalid_member_status':
        return failure('DATABASE_ERROR', 'Oda üyeliği güncellenemedi.');
      case 'profile_not_found':
        return failure('DATABASE_ERROR', 'Kullanıcı profilin bulunamadı.');
      case 'invite_code_generation_failed':
        return failure('DATABASE_ERROR', 'Davet kodu oluşturulamadı. Lütfen tekrar dene.');
    }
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
// CREATE ROOM
// =====================================================

async function createRoom(
  input: CreateRoomInput
): Promise<RoomServiceResult<RoomMutationResult>> {
  try {
    const errors = validateRoomSettings(input);

    if (Object.keys(errors).length > 0 || input.visibility !== 'private') {
      return failure(
        'INVALID_ROOM_SETTINGS',
        'Oda ayarlarını kontrol et.'
      );
    }

    const settings = normalizeRoomSettings(input);

    const { data, error } = await supabase.rpc('create_room', {
      p_name: settings.name,
      p_max_players: settings.maxPlayers,
      p_voting_duration: settings.votingDuration,
      p_option_permission: settings.optionPermission,
    });

    if (error) {
      return handleServiceError(error);
    }

    if (!Array.isArray(data) || data.length !== 1) {
      return failure('DATABASE_ERROR', 'Oda oluşturma sonucu doğrulanamadı. Aktif odanı kontrol et.');
    }

    const row: unknown = data[0];

    if (typeof row !== 'object' || row === null) {
      return failure('DATABASE_ERROR', 'Oda oluşturma sonucu doğrulanamadı. Aktif odanı kontrol et.');
    }

    const result = row as Record<string, unknown>;

    if (
      typeof result.room_id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.room_id) ||
      typeof result.invite_code !== 'string' ||
      !/^[A-Z0-9]{6}$/.test(result.invite_code)
    ) {
      return failure('DATABASE_ERROR', 'Oda oluşturma sonucu doğrulanamadı. Aktif odanı kontrol et.');
    }

    return success({
      roomId: result.room_id,
      inviteCode: result.invite_code,
    });
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// JOIN ROOM
// =====================================================

async function joinRoom(
  input: JoinRoomInput
): Promise<RoomServiceResult<RoomMutationResult>> {
  try {
    const inviteCode = normalizeRoomCode(input.inviteCode);
    const validationError = validateRoomCode(inviteCode);

    if (validationError) {
      return failure('INVALID_ROOM_CODE', validationError);
    }

    const { data, error } = await supabase.rpc('join_room', {
      p_invite_code: inviteCode,
    });

    if (error) {
      return handleServiceError(error);
    }

    const invalidResultMessage =
      'Odaya katılma sonucu doğrulanamadı. Aktif odanı kontrol et.';

    if (!Array.isArray(data) || data.length !== 1) {
      return failure('DATABASE_ERROR', invalidResultMessage);
    }

    const row: unknown = data[0];

    if (typeof row !== 'object' || row === null) {
      return failure('DATABASE_ERROR', invalidResultMessage);
    }

    const result = row as Record<string, unknown>;

    if (typeof result.error_code === 'string') {
      return handleServiceError({ code: 'P0001', message: result.error_code });
    }

    if (
      typeof result.room_id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.room_id) ||
      result.invite_code !== inviteCode
    ) {
      return failure('DATABASE_ERROR', invalidResultMessage);
    }

    return success({
      roomId: result.room_id,
      inviteCode,
    });
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// ROOM MEMBERSHIP AND SETTINGS MUTATIONS
// =====================================================

function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function leaveRoom(roomId: string): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId)) {
      return failure('ROOM_NOT_FOUND', 'Geçersiz oda kimliği.');
    }

    const { error } = await supabase.rpc('leave_room', {
      p_room_id: roomId,
    });

    if (error) return handleServiceError(error);
    return success(null);
  } catch (error) {
    return handleServiceError(error);
  }
}

async function kickMember(
  roomId: string,
  userId: string
): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId)) {
      return failure('ROOM_NOT_FOUND', 'Geçersiz oda kimliği.');
    }
    if (!isValidUuid(userId)) {
      return failure('PLAYER_NOT_FOUND', 'Geçersiz oyuncu kimliği.');
    }

    const { error } = await supabase.rpc('kick_member', {
      p_room_id: roomId,
      p_user_id: userId,
    });

    if (error) return handleServiceError(error);
    return success(null);
  } catch (error) {
    return handleServiceError(error);
  }
}

async function setPlayerReady(
  roomId: string,
  isReady: boolean
): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId)) {
      return failure('ROOM_NOT_FOUND', 'Geçersiz oda kimliği.');
    }
    if (typeof isReady !== 'boolean') {
      return failure('INVALID_READY_STATUS', 'Hazır olma durumu geçersiz.');
    }

    const { error } = await supabase.rpc('set_player_ready', {
      p_room_id: roomId,
      p_is_ready: isReady,
    });

    if (error) return handleServiceError(error);
    return success(null);
  } catch (error) {
    return handleServiceError(error);
  }
}

async function updateRoomSettings(
  roomId: string,
  input: RoomSettings
): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId)) {
      return failure('ROOM_NOT_FOUND', 'Geçersiz oda kimliği.');
    }
    if (Object.keys(validateRoomSettings(input)).length > 0) {
      return failure('INVALID_ROOM_SETTINGS', 'Oda ayarlarını kontrol et.');
    }

    const settings = normalizeRoomSettings(input);
    const { error } = await supabase.rpc('update_room_settings', {
      p_room_id: roomId,
      p_name: settings.name,
      p_max_players: settings.maxPlayers,
      p_voting_duration: settings.votingDuration,
      p_option_permission: settings.optionPermission,
    });

    if (error) return handleServiceError(error);
    return success(null);
  } catch (error) {
    return handleServiceError(error);
  }
}


// =====================================================
// ROOM SERVICE
// =====================================================

async function addTournamentOption(roomId: string, label: string): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId)) return failure('ROOM_NOT_FOUND', 'Geçersiz oda.');
    const value = label.trim();
    if (!value || Array.from(value).length > 50) return failure('INVALID_OPTION', 'Seçenek 1–50 karakter olmalı.');
    const { error } = await supabase.rpc('add_tournament_option', { p_room_id: roomId, p_label: value });
    return error ? handleServiceError(error) : success(null);
  } catch (error) { return handleServiceError(error); }
}

async function removeTournamentOption(roomId: string, optionId: string): Promise<RoomServiceResult<null>> {
  try {
    if (!isValidUuid(roomId) || !isValidUuid(optionId)) return failure('OPTION_NOT_FOUND', 'Geçersiz seçenek.');
    const { error } = await supabase.rpc('remove_tournament_option', { p_room_id: roomId, p_option_id: optionId });
    return error ? handleServiceError(error) : success(null);
  } catch (error) { return handleServiceError(error); }
}

export const roomService = {
  addTournamentOption,
  removeTournamentOption,
  createRoom,
  joinRoom,
  leaveRoom,
  kickMember,
  setPlayerReady,
  updateRoomSettings,
  getCurrentProfile,
  getRoomById,
  getMyActiveRoom,
  getRoomMembers,
  getCurrentTournament,
  getTournamentMembers,
  getTournamentOptions,
  getRoomDetails,
};
