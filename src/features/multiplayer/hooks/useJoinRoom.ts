
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import { roomService } from '../services/room.service';

import type {
  JoinRoomInput,
  RoomMutationResult,
  RoomServiceError,
  RoomServiceResult,
} from '../types/multiplayer.types';

// =====================================================
// HOOK RESULT
// =====================================================

interface UseJoinRoomResult {
  isJoining: boolean;
  error: RoomServiceError | null;

  joinRoom: (
    input: JoinRoomInput,
  ) => Promise<RoomServiceResult<RoomMutationResult>>;

  clearError: () => void;
}

// =====================================================
// USE JOIN ROOM
// =====================================================

export function useJoinRoom(): UseJoinRoomResult {
  const [isJoining, setIsJoining] = useState(false);

  const [error, setError] =
    useState<RoomServiceError | null>(null);

  const isJoiningRef = useRef(false);

  // ===================================================
  // CLEAR ERROR
  // ===================================================

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  // ===================================================
  // JOIN ROOM
  // ===================================================

  const joinRoom = useCallback(
    async (
      input: JoinRoomInput,
    ): Promise<RoomServiceResult<RoomMutationResult>> => {
      if (isJoiningRef.current) {
        return {
          success: false,
          data: null,
          error: {
            code: 'UNKNOWN_ERROR',
            message:
              'Odaya katılma işlemi zaten devam ediyor.',
          },
        };
      }

      isJoiningRef.current = true;

      setIsJoining(true);
      setError(null);

      try {
        const result = await roomService.joinRoom(input);

        if (!result.success) {
          setError(result.error);
        }

        return result;
      } catch {
        const unexpectedError: RoomServiceError = {
          code: 'UNKNOWN_ERROR',
          message:
            'Odaya katılırken beklenmeyen bir hata oluştu.',
        };

        setError(unexpectedError);

        return {
          success: false,
          data: null,
          error: unexpectedError,
        };
      } finally {
        isJoiningRef.current = false;

        setIsJoining(false);
      }
    },
    [],
  );

  // ===================================================
  // RETURN
  // ===================================================

  return {
    isJoining,
    error,
    joinRoom,
    clearError,
  };
}
