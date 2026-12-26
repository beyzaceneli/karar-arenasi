import { supabase } from '../../../lib/supabase';

import type {
  RoomRealtimeConnectionStatus,
  RoomRealtimeError,
  RoomRealtimeEventType,
  RoomRealtimeSubscription,
  RoomRealtimeSubscriptionOptions,
  RoomRealtimeTable,
} from '../types/room.realtime.types';

// =====================================================
// CONSTANTS
// =====================================================

const REALTIME_CHANNEL_PREFIX = 'karar-arenasi:room';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =====================================================
// HELPERS
// =====================================================

function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function createChannelName(roomId: string): string {
  return [
    REALTIME_CHANNEL_PREFIX,
    roomId,
    crypto.randomUUID(),
  ].join(':');
}

// =====================================================
// SUBSCRIBE TO ROOM
// =====================================================

function subscribeToRoom(
  options: RoomRealtimeSubscriptionOptions
): RoomRealtimeSubscription {
  const {
    roomId,
    tournamentId,
    onEvent,
    onStatusChange,
    onError,
  } = options;

  // ===================================================
  // 1. VALIDATE SUBSCRIPTION OPTIONS
  // ===================================================

  if (!isValidUuid(roomId)) {
    throw new Error('Invalid room ID.');
  }

  if (
    tournamentId != null &&
    !isValidUuid(tournamentId)
  ) {
    throw new Error('Invalid tournament ID.');
  }

  // ===================================================
  // 2. SUBSCRIPTION STATE
  // ===================================================

  let isDisposed = false;
  let hasConnected = false;

  let currentStatus:
    RoomRealtimeConnectionStatus = 'idle';

  let cleanupPromise: Promise<void> | null = null;

  // ===================================================
  // 3. STATUS MANAGEMENT
  // ===================================================

  function emitStatus(
    status: RoomRealtimeConnectionStatus
  ): void {
    if (isDisposed || currentStatus === status) {
      return;
    }

    currentStatus = status;
    onStatusChange(status);
  }

  // ===================================================
  // 4. ERROR MANAGEMENT
  // ===================================================

  function emitError(
    error: RoomRealtimeError
  ): void {
    if (isDisposed) {
      return;
    }

    onError(error);
  }

  // ===================================================
  // 5. EVENT MANAGEMENT
  // ===================================================

  function emitEvent(
    table: RoomRealtimeTable,
    eventType: RoomRealtimeEventType
  ): void {
    if (isDisposed) {
      return;
    }

    onEvent({
      roomId,
      table,
      eventType,
      receivedAt: Date.now(),
    });
  }

  // ===================================================
  // 6. CREATE REALTIME CHANNEL
  // ===================================================

  const channel = supabase.channel(
    createChannelName(roomId)
  );

  // ===================================================
  // 7. LISTEN TO ROOM CHANGES
  // ===================================================

  channel.on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'rooms',
      filter: `id=eq.${roomId}`,
    },
    () => {
      emitEvent('rooms', 'UPDATE');
    }
  );

  // ===================================================
  // 8. LISTEN TO ROOM MEMBER CHANGES
  // ===================================================

  channel.on(
    'postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'room_members',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      emitEvent('room_members', 'INSERT');
    }
  );

  channel.on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'room_members',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      emitEvent('room_members', 'UPDATE');
    }
  );

  // ===================================================
  // 9. LISTEN TO TOURNAMENT CHANGES
  // ===================================================

  channel.on(
    'postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'tournaments',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      emitEvent('tournaments', 'INSERT');
    }
  );

  channel.on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'tournaments',
      filter: `room_id=eq.${roomId}`,
    },
    () => {
      emitEvent('tournaments', 'UPDATE');
    }
  );

  // ===================================================
  // 10. LISTEN TO TOURNAMENT OPTION CHANGES
  // ===================================================

  if (tournamentId) {
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'tournament_options',
        filter: `tournament_id=eq.${tournamentId}`,
      },
      () => {
        emitEvent('tournament_options', 'INSERT');
      }
    );

    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'tournament_options',
        filter: `tournament_id=eq.${tournamentId}`,
      },
      () => {
        emitEvent('tournament_options', 'UPDATE');
      }
    );
  }

  // ===================================================
  // 11. START SUBSCRIPTION
  // ===================================================

  emitStatus('connecting');

  channel.subscribe((status) => {
    if (isDisposed) {
      return;
    }

    switch (status) {
      case 'SUBSCRIBED': {
        hasConnected = true;

        emitStatus('connected');

        break;
      }

      case 'CHANNEL_ERROR': {
        emitStatus(
          hasConnected ? 'reconnecting' : 'error'
        );

        emitError({
          code: 'SUBSCRIPTION_ERROR',
          message:
            'Gerçek zamanlı bağlantıda bir hata oluştu.',
        });

        break;
      }

      case 'TIMED_OUT': {
        emitStatus(
          hasConnected ? 'reconnecting' : 'error'
        );

        emitError({
          code: 'CONNECTION_TIMEOUT',
          message:
            'Gerçek zamanlı bağlantı zaman aşımına uğradı.',
        });

        break;
      }

      case 'CLOSED': {
        emitStatus('disconnected');

        emitError({
          code: 'CHANNEL_CLOSED',
          message:
            'Gerçek zamanlı bağlantı kapatıldı.',
        });

        break;
      }

      default: {
        emitStatus('error');

        emitError({
          code: 'UNKNOWN_ERROR',
          message:
            'Bilinmeyen bir bağlantı hatası oluştu.',
        });
      }
    }
  });

  // ===================================================
  // 12. CLEANUP SUBSCRIPTION
  // ===================================================

  function unsubscribe(): Promise<void> {
    if (cleanupPromise) {
      return cleanupPromise;
    }

    isDisposed = true;

    cleanupPromise = (async () => {
      const result = await supabase.removeChannel(
        channel
      );

      if (result !== 'ok') {
        throw new Error(
          'Realtime channel could not be removed.'
        );
      }
    })();

    return cleanupPromise;
  }

  // ===================================================
  // 13. RETURN SUBSCRIPTION
  // ===================================================

  return {
    unsubscribe,
  };
}

// =====================================================
// ROOM REALTIME SERVICE
// =====================================================

export const roomRealtimeService = {
  subscribeToRoom,
};