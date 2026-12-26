import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useAuth } from '../../auth/hooks/useAuth';

import { roomService } from '../services/room.service';

import type {
  Room,
  RoomServiceError,
  RoomServiceResult,
} from '../types/multiplayer.types';

// =====================================================
// TYPES
// =====================================================

type ActiveRoomStatus =
  | 'idle'
  | 'loading'
  | 'empty'
  | 'active'
  | 'error';

interface ActiveRoomState {
  userId: string | null;
  activeRoom: Room | null;
  status: ActiveRoomStatus;
  error: RoomServiceError | null;
  leaveError: RoomServiceError | null;
  isLeaving: boolean;
}

interface ActiveRoomScope {
  userId: string;
  disposed: boolean;
  isRefreshing: boolean;
  isLeaving: boolean;
}

interface UseActiveRoomResult {
  activeRoom: Room | null;
  status: ActiveRoomStatus;
  error: RoomServiceError | null;
  leaveError: RoomServiceError | null;

  isLoading: boolean;
  isLeaving: boolean;
  hasActiveRoom: boolean;
  canCreateOrJoinRoom: boolean;
  canLeaveRoom: boolean;
  isHost: boolean;

  refresh: () => Promise<void>;

  leaveRoom: () => Promise<RoomServiceResult<null>>;

  clearLeaveError: () => void;
}

// =====================================================
// INITIAL STATE
// =====================================================

function createInitialState(
  userId: string | null,
): ActiveRoomState {
  return {
    userId,
    activeRoom: null,
    status: userId ? 'loading' : 'idle',
    error: null,
    leaveError: null,
    isLeaving: false,
  };
}

// =====================================================
// ERROR HELPERS
// =====================================================

function createUnexpectedError(): RoomServiceError {
  return {
    code: 'UNKNOWN_ERROR',
    message:
      'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.',
  };
}

function createFailure(
  error: RoomServiceError,
): RoomServiceResult<null> {
  return {
    success: false,
    data: null,
    error,
  };
}

// =====================================================
// USE ACTIVE ROOM
// =====================================================

export function useActiveRoom({ autoRefresh = true }: { autoRefresh?: boolean } = {}): UseActiveRoomResult {
  const {
    user,
    isAuthenticated,
    isLoading: isAuthLoading,
    isPasswordRecovery,
  } = useAuth();

  const userId =
    !isAuthLoading &&
    isAuthenticated &&
    !isPasswordRecovery
      ? user?.id ?? null
      : null;

  const [state, setState] = useState<ActiveRoomState>(
    () => createInitialState(userId),
  );

  const scopeRef = useRef<ActiveRoomScope | null>(
    null,
  );

  // ===================================================
  // REFRESH ACTIVE ROOM
  // ===================================================

  const refresh = useCallback(async (): Promise<void> => {
    const scope = scopeRef.current;

    if (
      !scope ||
      scope.disposed ||
      scope.userId !== userId ||
      scope.isRefreshing ||
      scope.isLeaving
    ) {
      return;
    }

    scope.isRefreshing = true;

    setState((previous) => ({
      ...(
        previous.userId === scope.userId
          ? previous
          : createInitialState(scope.userId)
      ),
      activeRoom: null,
      status: 'loading',
      error: null,
    }));

    try {
      const result =
        await roomService.getMyActiveRoom();

      if (
        scope.disposed ||
        scopeRef.current !== scope
      ) {
        return;
      }

      if (!result.success) {
        setState((previous) => ({
          ...previous,
          activeRoom: null,
          status: 'error',
          error: result.error,
        }));

        return;
      }

      if (result.data?.status === 'closed') {
        setState((previous) => ({
          ...previous,
          activeRoom: null,
          status: 'error',
          error: {
            code: 'ROOM_CLOSED',
            message:
              'Oda kapatılmış. Üyelik bilgilerin doğrulanamadı.',
          },
        }));

        return;
      }

      setState((previous) => ({
        ...previous,
        activeRoom: result.data,
        status: result.data ? 'active' : 'empty',
        error: null,
      }));
    } catch {
      if (
        scope.disposed ||
        scopeRef.current !== scope
      ) {
        return;
      }

      setState((previous) => ({
        ...previous,
        activeRoom: null,
        status: 'error',
        error: createUnexpectedError(),
      }));
    } finally {
      scope.isRefreshing = false;
    }
  }, [userId]);

  // ===================================================
  // AUTH SESSION AND INITIAL FETCH
  // ===================================================

  useEffect(() => {
    if (!userId) {
      return;
    }

    const scope: ActiveRoomScope = {
      userId,
      disposed: false,
      isRefreshing: false,
      isLeaving: false,
    };

    scopeRef.current = scope;

    const initialFetchTimer = window.setTimeout(() => {
      void refresh();
    }, 0);

    function handleWindowFocus(): void {
      if (autoRefresh) void refresh();
    }

    function handleOnline(): void {
      if (autoRefresh) void refresh();
    }

    function handleVisibilityChange(): void {
      if (autoRefresh && document.visibilityState === 'visible') {
        void refresh();
      }
    }

    window.addEventListener(
      'focus',
      handleWindowFocus,
    );

    window.addEventListener(
      'online',
      handleOnline,
    );

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange,
    );

    return () => {
      scope.disposed = true;

      window.clearTimeout(initialFetchTimer);

      window.removeEventListener(
        'focus',
        handleWindowFocus,
      );

      window.removeEventListener(
        'online',
        handleOnline,
      );

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );

      if (scopeRef.current === scope) {
        scopeRef.current = null;
      }
    };
  }, [userId, refresh, autoRefresh]);

  // ===================================================
  // CURRENT SESSION STATE
  // ===================================================

  const currentState =
    userId && state.userId === userId
      ? state
      : createInitialState(userId);

  const {
    activeRoom,
    status,
    error,
    leaveError,
    isLeaving,
  } = currentState;

  // ===================================================
  // LEAVE ROOM
  // ===================================================

  const leaveRoom = useCallback(
    async (): Promise<RoomServiceResult<null>> => {
      const scope = scopeRef.current;

      if (
        !scope ||
        scope.disposed ||
        scope.userId !== userId
      ) {
        return createFailure({
          code: 'UNAUTHENTICATED',
          message: 'Önce giriş yapmalısın.',
        });
      }

      if (
        scope.isLeaving ||
        scope.isRefreshing
      ) {
        return createFailure({
          code: 'UNKNOWN_ERROR',
          message:
            'Devam eden işlemin tamamlanmasını bekle.',
        });
      }

      if (!activeRoom || status !== 'active') {
        return createFailure({
          code: 'NOT_ROOM_MEMBER',
          message: 'Aktif oda bulunamadı.',
        });
      }

      if (activeRoom.status === 'playing') {
        return createFailure({
          code: 'ROOM_ALREADY_STARTED',
          message:
            'Turnuva sırasında odadan ayrılamazsın.',
        });
      }

      scope.isLeaving = true;

      setState((previous) => ({
        ...previous,
        isLeaving: true,
        leaveError: null,
      }));

      let result: RoomServiceResult<null>;

      try {
        result = await roomService.leaveRoom(
          activeRoom.id,
        );
      } catch {
        result = createFailure(
          createUnexpectedError(),
        );
      } finally {
        scope.isLeaving = false;
      }

      if (
        scope.disposed ||
        scopeRef.current !== scope
      ) {
        return result;
      }

      setState((previous) => ({
        ...previous,
        isLeaving: false,
        leaveError: result.success
          ? null
          : result.error,
      }));

      // Başarılı veya başarısız işlem sonrasında
      // gerçek üyelik durumunu sunucudan doğrula.
      await refresh();

      return result;
    },
    [activeRoom, status, userId, refresh],
  );

  // ===================================================
  // CLEAR LEAVE ERROR
  // ===================================================

  const clearLeaveError = useCallback((): void => {
    setState((previous) =>
      previous.userId === userId
        ? {
            ...previous,
            leaveError: null,
          }
        : previous,
    );
  }, [userId]);

  // ===================================================
  // DERIVED STATE
  // ===================================================

  const isLoading =
    isAuthLoading || status === 'loading';

  const hasActiveRoom =
    status === 'active' && activeRoom !== null;

  const canCreateOrJoinRoom =
    userId !== null &&
    status === 'empty' &&
    !isLoading &&
    !isLeaving;

  const canLeaveRoom =
    hasActiveRoom &&
    !isLoading &&
    !isLeaving &&
    (
      activeRoom?.status === 'waiting' ||
      activeRoom?.status === 'completed'
    );

  const isHost =
    hasActiveRoom &&
    activeRoom?.hostId === userId;

  // ===================================================
  // RETURN
  // ===================================================

  return {
    activeRoom,
    status,
    error,
    leaveError,

    isLoading,
    isLeaving,
    hasActiveRoom,
    canCreateOrJoinRoom,
    canLeaveRoom,
    isHost,

    refresh,
    leaveRoom,
    clearLeaveError,
  };
}
