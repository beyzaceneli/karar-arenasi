import type {
  RoomDetails,
  RoomServiceError,
} from './multiplayer.types';

// =====================================================
// REALTIME TABLES
// =====================================================

export type RoomRealtimeTable =
  | 'rooms'
  | 'room_members'
  | 'tournaments'
  | 'tournament_options';

// =====================================================
// REALTIME EVENT TYPES
// =====================================================

export type RoomRealtimeEventType =
  | 'INSERT'
  | 'UPDATE'
  | 'DELETE';

// =====================================================
// REALTIME CONNECTION STATUS
// =====================================================

export type RoomRealtimeConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

// =====================================================
// REALTIME CHANGE EVENT
// =====================================================

export interface RoomRealtimeEvent {
  roomId: string;
  table: RoomRealtimeTable;
  eventType: RoomRealtimeEventType;
  receivedAt: number;
}

// =====================================================
// REALTIME ERROR
// =====================================================

export type RoomRealtimeErrorCode =
  | 'SUBSCRIPTION_ERROR'
  | 'CONNECTION_TIMEOUT'
  | 'CHANNEL_CLOSED'
  | 'UNKNOWN_ERROR';

export interface RoomRealtimeError {
  code: RoomRealtimeErrorCode;
  message: string;
}

// =====================================================
// REALTIME SUBSCRIPTION OPTIONS
// =====================================================

export interface RoomRealtimeSubscriptionOptions {
  roomId: string;
  tournamentId?: string | null;

  onEvent: (event: RoomRealtimeEvent) => void;

  onStatusChange: (
    status: RoomRealtimeConnectionStatus
  ) => void;

  onError: (error: RoomRealtimeError) => void;
}

// =====================================================
// REALTIME SUBSCRIPTION
// =====================================================

export interface RoomRealtimeSubscription {
  unsubscribe: () => Promise<void>;
}

// =====================================================
// ROOM REALTIME REFRESH REASONS
// =====================================================

export type RoomRealtimeRefreshReason =
  | 'initial'
  | 'realtime_event'
  | 'reconnected'
  | 'membership_check'
  | 'manual';

// =====================================================
// ROOM ACCESS STATUS
// =====================================================

export type RoomRealtimeAccessStatus =
  | 'unknown'
  | 'allowed'
  | 'denied';

// =====================================================
// USE ROOM REALTIME OPTIONS
// =====================================================

export interface UseRoomRealtimeOptions {
  roomId: string | null;
  enabled?: boolean;
}

// =====================================================
// USE ROOM REALTIME STATE
// =====================================================

export interface RoomRealtimeState {
  roomDetails: RoomDetails | null;

  connectionStatus: RoomRealtimeConnectionStatus;

  accessStatus: RoomRealtimeAccessStatus;

  isLoading: boolean;

  isRefreshing: boolean;

  error: RoomServiceError | null;

  realtimeError: RoomRealtimeError | null;

  lastEvent: RoomRealtimeEvent | null;

  lastSyncedAt: number | null;
}

// =====================================================
// USE ROOM REALTIME RESULT
// =====================================================

export interface UseRoomRealtimeResult
  extends RoomRealtimeState {
  isConnected: boolean;

  refresh: () => Promise<void>;
}