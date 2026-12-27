
import { ROUTES } from './route.constants';

import {
  normalizeRoomCode,
  validateRoomCode,
} from '../features/multiplayer/utils/room.validation';

const ALLOWED_RETURN_PATHS = new Set<string>([
  ROUTES.ONLINE,
  ROUTES.PROFILE,
  ROUTES.CREATE_ROOM,
  ROUTES.JOIN_ROOM,
]);

const ROOM_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROOM_PATH_PATTERN =
  /^\/online\/room\/([0-9a-f-]+)$/i;

// =====================================================
// ROOM ROUTE
// =====================================================

export function isValidRoomId(
  roomId: unknown,
): roomId is string {
  return (
    typeof roomId === 'string' &&
    ROOM_ID_PATTERN.test(roomId)
  );
}

export function getRoomPath(
  roomId: string,
): string {
  if (!isValidRoomId(roomId)) {
    return ROUTES.ONLINE;
  }

  return ROUTES.ROOM.replace(
    ':roomId',
    roomId.toLowerCase(),
  );
}

// =====================================================
// INVITE CODE
// =====================================================

export function getRoomCodeFromSearch(
  search: string,
): string {
  const searchParams = new URLSearchParams(search);

  const rawCode = searchParams.get('code') ?? '';

  const normalizedCode = normalizeRoomCode(rawCode);

  if (validateRoomCode(normalizedCode)) {
    return '';
  }

  return normalizedCode;
}

// =====================================================
// SAFE RETURN PATH
// =====================================================

export function getSafeReturnPath(
  returnPath: unknown,
): string {
  if (
    typeof returnPath !== 'string' ||
    !returnPath.startsWith('/') ||
    returnPath.startsWith('//')
  ) {
    return ROUTES.ONLINE;
  }

  try {
    const baseUrl = 'https://karar-arenasi.invalid';

    const parsedUrl = new URL(returnPath, baseUrl);

    if (parsedUrl.origin !== baseUrl) {
      return ROUTES.ONLINE;
    }

    const roomMatch =
      ROOM_PATH_PATTERN.exec(parsedUrl.pathname);

    if (roomMatch && isValidRoomId(roomMatch[1])) {
      return getRoomPath(roomMatch[1]);
    }

    if (!ALLOWED_RETURN_PATHS.has(parsedUrl.pathname)) {
      return ROUTES.ONLINE;
    }

    if (parsedUrl.pathname === ROUTES.JOIN_ROOM) {
      const roomCode = getRoomCodeFromSearch(
        parsedUrl.search,
      );

      if (roomCode) {
        const searchParams = new URLSearchParams({
          code: roomCode,
        });

        return `${ROUTES.JOIN_ROOM}?${searchParams.toString()}`;
      }
    }

    return parsedUrl.pathname;
  } catch {
    return ROUTES.ONLINE;
  }
}

// =====================================================
// AUTH REDIRECT
// =====================================================

export function createAuthRedirectPath(
  returnPath: string,
): string {
  const safeReturnPath = getSafeReturnPath(returnPath);

  const searchParams = new URLSearchParams({
    returnTo: safeReturnPath,
  });

  return `${ROUTES.AUTH}?${searchParams.toString()}`;
}

export function getAuthReturnPath(
  search: string,
): string {
  const searchParams = new URLSearchParams(search);

  return getSafeReturnPath(
    searchParams.get('returnTo'),
  );
}
