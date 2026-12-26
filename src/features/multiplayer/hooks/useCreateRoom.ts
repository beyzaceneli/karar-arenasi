import { useCallback, useRef, useState } from 'react';

import { roomService } from '../services/room.service';

import type {
  CreateRoomInput,
  RoomMutationResult,
  RoomServiceError,
  RoomServiceResult,
} from '../types/multiplayer.types';

// =====================================================
// HOOK RESULT
// =====================================================

interface UseCreateRoomResult {
  isCreating: boolean;
  error: RoomServiceError | null;

  createRoom: (
    settings: CreateRoomInput
  ) => Promise<RoomServiceResult<RoomMutationResult>>;

  clearError: () => void;
}

// =====================================================
// USE CREATE ROOM
// =====================================================

export function useCreateRoom(): UseCreateRoomResult {
  const [isCreating, setIsCreating] = useState(false);

  const [error, setError] =
    useState<RoomServiceError | null>(null);

  const isCreatingRef = useRef(false);

  // ===================================================
  // CLEAR ERROR
  // ===================================================

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  // ===================================================
  // CREATE ROOM
  // ===================================================

  const createRoom = useCallback(
    async (
      settings: CreateRoomInput
    ): Promise<RoomServiceResult<RoomMutationResult>> => {
      if (isCreatingRef.current) {
        return {
          success: false,
          data: null,
          error: {
            code: 'UNKNOWN_ERROR',
            message:
              'Oda oluşturma işlemi zaten devam ediyor.',
          },
        };
      }

      isCreatingRef.current = true;

      setIsCreating(true);
      setError(null);

      try {
        const result =
          await roomService.createRoom(settings);

        if (!result.success) {
          setError(result.error);
        }

        return result;
      } catch {
        const unexpectedError: RoomServiceError = {
          code: 'UNKNOWN_ERROR',
          message:
            'Oda oluşturulurken beklenmeyen bir hata oluştu.',
        };

        setError(unexpectedError);

        return {
          success: false,
          data: null,
          error: unexpectedError,
        };
      } finally {
        isCreatingRef.current = false;

        setIsCreating(false);
      }
    },
    []
  );

  // ===================================================
  // RETURN HOOK RESULT
  // ===================================================

  return {
    isCreating,
    error,
    createRoom,
    clearError,
  };
}