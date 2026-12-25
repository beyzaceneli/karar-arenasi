
import { ROUTES } from './route.constants';

import {
  normalizeRoomCode,
  validateRoomCode,
} from '../features/multiplayer/utils/room.validation';

const ALLOWED_RETURN_PATHS = new Set<string>([
  ROUTES.ONLINE,
  ROUTES.CREATE_ROOM,
  ROUTES.JOIN_ROOM,
]);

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
