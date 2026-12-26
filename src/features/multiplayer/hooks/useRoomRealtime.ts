import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useAuth } from '../../auth/hooks/useAuth';

import { roomService } from '../services/room.service';
import { roomRealtimeService } from '../services/room.realtime.service';

import type {
  RoomRealtimeState,
  RoomRealtimeSubscription,
  UseRoomRealtimeOptions,
  UseRoomRealtimeResult,
} from '../types/room.realtime.types';

// =====================================================
// CONSTANTS
// =====================================================

const REFRESH_DEBOUNCE_MS = 250;

const MEMBERSHIP_CHECK_INTERVAL_MS = 15_000;
const RECONNECT_MAX_DELAY_MS = 30_000;
const SDK_RECOVERY_GRACE_MS = 30_000;

// =====================================================
// INITIAL STATE
// =====================================================

function createInitialState(
  isLoading = false
): RoomRealtimeState {
  return {
    roomDetails: null,
    connectionStatus: 'idle',
    accessStatus: 'unknown',
    isLoading,
    isRefreshing: false,
    error: null,
    realtimeError: null,
    lastEvent: null,
    lastSyncedAt: null,
  };
}

// =====================================================
// USE ROOM REALTIME
// =====================================================

export function useRoomRealtime({
  roomId,
  enabled = true,
}: UseRoomRealtimeOptions): UseRoomRealtimeResult {
  const { user, isAuthenticated, isLoading } = useAuth();

  const userId = user?.id ?? null;

  const active =
    enabled &&
    Boolean(roomId) &&
    Boolean(userId) &&
    isAuthenticated &&
    !isLoading;

  const scopeKey = active
    ? `${userId}:${roomId}`
    : null;

  // ===================================================
  // 1. STATE
  // ===================================================

  const [snapshot, setSnapshot] = useState<{
    scopeKey: string | null;
    state: RoomRealtimeState;
  }>(() => ({
    scopeKey: null,
    state: createInitialState(),
  }));

  const refreshRef = useRef<
    (() => Promise<void>) | null
  >(null);

  // ===================================================
  // 2. MANUAL REFRESH
  // ===================================================

  const refresh = useCallback(async (): Promise<void> => {
    await refreshRef.current?.();
  }, []);

  // ===================================================
  // 3. ROOM LIFECYCLE
  // ===================================================

  useEffect(() => {
    if (!active || !roomId || !userId || !scopeKey) {
      refreshRef.current = null;

      return;
    }

    let isDisposed = false;
    let accessDenied = false;

    let subscription:
      RoomRealtimeSubscription | null = null;

    let subscribedTournamentId: string | null = null;

    let subscriptionVersion = 0;

    let refreshTimer:
      ReturnType<typeof setTimeout> | null = null;

    let membershipTimer:
      ReturnType<typeof setInterval> | null = null;

    let refreshPromise: Promise<void> | null = null;

    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;
    let desiredTournamentId: string | null = null;
    let hasLoadedRoom = false;

    function cancelRetry(): void {
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    }

    function scheduleReconnect(allowSdkRecovery = false): void {
      if (isDisposed || accessDenied || !navigator.onLine || retryTimer !== null) {
        return;
      }

      const delay = allowSdkRecovery
        ? SDK_RECOVERY_GRACE_MS
        : Math.min(1000 * 2 ** Math.min(retryAttempt++, 5), RECONNECT_MAX_DELAY_MS);

      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (isDisposed || accessDenied || !navigator.onLine) return;
        closeSubscription();
        if (hasLoadedRoom) ensureSubscription(desiredTournamentId);
        void refreshRoom();
      }, delay);
    }

    let refreshQueued = false;
    let hasLoaded = false;

    // =================================================
    // 4. SAFE STATE UPDATES
    // =================================================

    function updateState(
      changes: Partial<RoomRealtimeState>
    ): void {
      if (isDisposed) {
        return;
      }

      setSnapshot((previous) => ({
        scopeKey,
        state: {
          ...(previous.scopeKey === scopeKey
            ? previous.state
            : createInitialState(true)),
          ...changes,
        },
      }));
    }

    // =================================================
    // 5. SUBSCRIPTION CLEANUP
    // =================================================

    function closeSubscription(): void {
      subscriptionVersion += 1;

      const previousSubscription = subscription;

      subscription = null;
      subscribedTournamentId = null;

      if (previousSubscription) {
        void previousSubscription
          .unsubscribe()
          .catch(() => {
            console.warn(
              'Room Realtime subscription cleanup failed.'
            );
          });
      }
    }

    // =================================================
    // 6. ACCESS DENIED
    // =================================================

    function denyAccess(): void {
      accessDenied = true;
      cancelRetry();
      refreshQueued = false;

      if (refreshTimer !== null) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
      }

      if (membershipTimer !== null) {
        clearInterval(membershipTimer);
        membershipTimer = null;
      }

      closeSubscription();

      updateState({
        roomDetails: null,
        accessStatus: 'denied',
        connectionStatus: 'disconnected',
        isLoading: false,
        isRefreshing: false,
        lastEvent: null,
        lastSyncedAt: null,
        realtimeError: null,
        error: {
          code: 'NOT_ROOM_MEMBER',
          message:
            'Bu odaya erişim yetkiniz bulunmuyor.',
        },
      });
    }

    // =================================================
    // 7. SCHEDULE REFRESH
    // =================================================

    function scheduleRefresh(): void {
      if (isDisposed || accessDenied) {
        return;
      }

      if (refreshTimer !== null) {
        return;
      }

      refreshTimer = setTimeout(() => {
        refreshTimer = null;

        void refreshRoom();
      }, REFRESH_DEBOUNCE_MS);
    }

    // =================================================
    // 8. CREATE OR UPDATE SUBSCRIPTION
    // =================================================

    function ensureSubscription(
      tournamentId: string | null
    ): void {
      if (isDisposed || accessDenied) {
        return;
      }

      desiredTournamentId = tournamentId;
      if (!navigator.onLine) return;

      if (
        subscription &&
        subscribedTournamentId === tournamentId
      ) {
        return;
      }

      cancelRetry();
      closeSubscription();

      const currentVersion = subscriptionVersion;

      subscribedTournamentId = tournamentId;

      updateState({
        connectionStatus: 'connecting',
        realtimeError: null,
      });

      try {
        subscription =
          roomRealtimeService.subscribeToRoom({
            roomId: roomId!,
            tournamentId,

            onEvent: (event) => {
              if (
                isDisposed ||
                accessDenied ||
                currentVersion !== subscriptionVersion
              ) {
                return;
              }

              updateState({
                lastEvent: event,
              });

              scheduleRefresh();
            },

            onStatusChange: (status) => {
              if (
                isDisposed ||
                accessDenied ||
                currentVersion !== subscriptionVersion
              ) {
                return;
              }

              updateState({
                connectionStatus: status,
              });

              if (status === 'connected') {
                cancelRetry();
                retryAttempt = 0;
                updateState({
                  realtimeError: null,
                });

                scheduleRefresh();
              } else if (status === 'disconnected') {
                cancelRetry();
                scheduleReconnect();
              } else if (status === 'error' || status === 'reconnecting') {
                scheduleReconnect(true);
              }
            },

            onError: (error) => {
              if (
                isDisposed ||
                accessDenied ||
                currentVersion !== subscriptionVersion
              ) {
                return;
              }

              updateState({
                realtimeError: error,
              });
            },
          });
      } catch {
        subscription = null;
        scheduleReconnect();

        updateState({
          connectionStatus: 'error',
          realtimeError: {
            code: 'SUBSCRIPTION_ERROR',
            message:
              'Gerçek zamanlı bağlantı başlatılamadı.',
          },
        });
      }
    }

    // =================================================
    // 9. FETCH ROOM DATA
    // =================================================

    async function fetchRoomDetails(): Promise<void> {
      if (isDisposed || accessDenied || !navigator.onLine) {
        return;
      }

      updateState({
        isLoading: !hasLoaded,
        isRefreshing: hasLoaded,
        error: null,
      });

      try {
        const result =
          await roomService.getRoomDetails(roomId!);

        if (isDisposed || accessDenied || !navigator.onLine) {
          return;
        }

        if (!result.success) {
          const accessErrorCodes = [
            'UNAUTHENTICATED',
            'ROOM_NOT_FOUND',
            'NOT_ROOM_MEMBER',
            'ROOM_KICKED',
            'ROOM_CLOSED',
            'PERMISSION_DENIED',
          ];

          if (
            accessErrorCodes.includes(
              result.error.code
            )
          ) {
            denyAccess();

            return;
          }

          updateState({
            error: result.error,
            accessStatus: 'unknown',
            roomDetails: null,
          });

          return;
        }

        const details = result.data;

        // =============================================
        // CHECK CURRENT PLAYER MEMBERSHIP
        // =============================================

        const currentPlayer = details.players.find(
          (player) => player.userId === userId
        );

        const hasRoomAccess =
          currentPlayer !== undefined &&
          (
            currentPlayer.status === 'active' ||
            currentPlayer.status === 'disconnected'
          );

        if (
          !hasRoomAccess ||
          details.room.status === 'closed'
        ) {
          denyAccess();

          return;
        }

        // =============================================
        // UPDATE ROOM STATE
        // =============================================

        hasLoaded = true;
        hasLoadedRoom = true;

        updateState({
          roomDetails: details,
          accessStatus: 'allowed',
          error: null,
          lastSyncedAt: Date.now(),
        });

        // =============================================
        // SYNCHRONIZE TOURNAMENT SUBSCRIPTION
        // =============================================

        ensureSubscription(
          details.currentTournament?.id ?? null
        );
      } catch {
        if (isDisposed || accessDenied) {
          return;
        }

        updateState({
          accessStatus: 'unknown',
          roomDetails: null,
          error: {
            code: 'UNKNOWN_ERROR',
            message:
              'Oda bilgileri alınırken bir hata oluştu.',
          },
        });
      } finally {
        updateState({
          isLoading: false,
          isRefreshing: false,
        });
      }
    }

    // =================================================
    // 10. REFRESH QUEUE
    // =================================================

    function refreshRoom(): Promise<void> {
      if (isDisposed || accessDenied) {
        return Promise.resolve();
      }

      if (refreshPromise) {
        refreshQueued = true;

        return refreshPromise;
      }

      refreshPromise = (async () => {
        do {
          refreshQueued = false;

          await fetchRoomDetails();
        } while (
          refreshQueued &&
          !isDisposed &&
          !accessDenied
        );
      })().finally(() => {
        refreshPromise = null;
      });

      return refreshPromise;
    }

    // =================================================
    // 11. REGISTER MANUAL REFRESH
    // =================================================

    const manualRefresh = (): Promise<void> =>
      refreshRoom();

    refreshRef.current = manualRefresh;

    // =================================================
    // 12. INITIAL DATA FETCH
    // =================================================

    refreshTimer = setTimeout(() => {
      refreshTimer = null;

      if (isDisposed || accessDenied) {
        return;
      }

      setSnapshot({
        scopeKey,
        state: createInitialState(true),
      });

      if (navigator.onLine) {
        void refreshRoom();
      } else {
        handleOffline();
      }
    }, 0);

    // =================================================
    // 13. PERIODIC MEMBERSHIP CHECK
    // =================================================

    membershipTimer = setInterval(() => {
      void refreshRoom();
    }, MEMBERSHIP_CHECK_INTERVAL_MS);

    // =================================================
    // 14. BROWSER CONNECTION LIFECYCLE
    // =================================================

    function handleOffline(): void {
      if (isDisposed || accessDenied) return;
      cancelRetry();
      closeSubscription();
      updateState({
        connectionStatus: 'disconnected',
        accessStatus: 'unknown',
        roomDetails: null,
        isLoading: false,
        isRefreshing: false,
      });
    }

    function handleOnline(): void {
      if (isDisposed || accessDenied) return;
      retryAttempt = 0;
      cancelRetry();
      closeSubscription();
      void refreshRoom();
    }

    function handleVisibilityChange(): void {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        scheduleRefresh();
      }
    }

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isDisposed = true;
      cancelRetry();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      refreshQueued = false;

      if (refreshTimer !== null) {
        clearTimeout(refreshTimer);
      }

      if (membershipTimer !== null) {
        clearInterval(membershipTimer);
      }

      if (refreshRef.current === manualRefresh) {
        refreshRef.current = null;
      }

      closeSubscription();
    };
  }, [
    active,
    roomId,
    userId,
    scopeKey,
  ]);

  // ===================================================
  // 15. PREVENT STALE ROOM DATA
  // ===================================================

  const state =
    active && snapshot.scopeKey === scopeKey
      ? snapshot.state
      : createInitialState(
          active || (enabled && Boolean(roomId) && isLoading)
        );

  // ===================================================
  // 16. RETURN HOOK RESULT
  // ===================================================

  return {
    ...state,

    isConnected:
      state.connectionStatus === 'connected',

    refresh,
  };
}