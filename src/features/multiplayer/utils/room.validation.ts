
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  MAX_ROOM_NAME_LENGTH,
  DEFAULT_ROOM_NAME,
  ROOM_CODE_LENGTH,
  VOTING_DURATION_OPTIONS,
  OPTION_PERMISSION_OPTIONS,
} from '../constants';

import type {
  RoomSettings,
  RoomSettingsErrors,
  CreateRoomInput,
} from '../types/multiplayer.types';

export function validateRoomName(
  name: string,
): string | null {
  if (name.trim().length > MAX_ROOM_NAME_LENGTH) {
    return `Oda adı en fazla ${MAX_ROOM_NAME_LENGTH} karakter olabilir.`;
  }

  return null;
}

export function validateMaxPlayers(
  maxPlayers: number,
): string | null {
  if (
    !Number.isInteger(maxPlayers) ||
    maxPlayers < MIN_PLAYERS ||
    maxPlayers > MAX_PLAYERS
  ) {
    return `Oyuncu kapasitesi ${MIN_PLAYERS} ile ${MAX_PLAYERS} arasında olmalıdır.`;
  }

  return null;
}

export function validateVotingDuration(
  votingDuration: unknown,
): string | null {
  const isValid = VOTING_DURATION_OPTIONS.some(
    (option) => option.value === votingDuration,
  );

  if (!isValid) {
    return 'Geçerli bir oylama süresi seçmelisin.';
  }

  return null;
}

export function validateOptionPermission(
  optionPermission: unknown,
): string | null {
  const isValid = OPTION_PERMISSION_OPTIONS.some(
    (option) => option.value === optionPermission,
  );

  if (!isValid) {
    return 'Geçerli bir seçenek ekleme yetkisi seçmelisin.';
  }

  return null;
}

export function validateRoomSettings(
  settings: RoomSettings,
): RoomSettingsErrors {
  const errors: RoomSettingsErrors = {};

  const nameError = validateRoomName(settings.name);

  const maxPlayersError = validateMaxPlayers(
    settings.maxPlayers,
  );

  const votingDurationError = validateVotingDuration(
    settings.votingDuration,
  );

  const optionPermissionError = validateOptionPermission(
    settings.optionPermission,
  );

  if (nameError) {
    errors.name = nameError;
  }

  if (maxPlayersError) {
    errors.maxPlayers = maxPlayersError;
  }

  if (votingDurationError) {
    errors.votingDuration = votingDurationError;
  }

  if (optionPermissionError) {
    errors.optionPermission = optionPermissionError;
  }

  return errors;
}

export function normalizeRoomSettings(
  settings: RoomSettings,
): CreateRoomInput {
  return {
    name: settings.name.trim() || DEFAULT_ROOM_NAME,
    maxPlayers: settings.maxPlayers,
    votingDuration: settings.votingDuration,
    optionPermission: settings.optionPermission,
    visibility: 'private',
  };
}

export function normalizeRoomCode(
  roomCode: string,
): string {
  return roomCode
    .trim()
    .replace(/[a-z]/g, (letter) => letter.toUpperCase());
}

export function validateRoomCode(
  roomCode: string,
): string | null {
  const normalizedCode = normalizeRoomCode(roomCode);

  if (!normalizedCode) {
    return 'Davet kodunu girmelisin.';
  }

  if (normalizedCode.length !== ROOM_CODE_LENGTH) {
    return `Davet kodu ${ROOM_CODE_LENGTH} karakter olmalıdır.`;
  }

  if (!/^[A-Z0-9]+$/.test(normalizedCode)) {
    return 'Davet kodu yalnızca harf ve rakam içerebilir.';
  }

  return null;
}
