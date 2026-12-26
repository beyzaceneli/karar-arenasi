
import { createContext } from 'react';

import type {
  RoomDetails,
} from '../types/multiplayer.types';

import type {
  UseRoomRealtimeResult,
} from '../types/room.realtime.types';

// =====================================================
// ROOM CONTEXT TYPE
// =====================================================

export interface RoomContextValue
  extends UseRoomRealtimeResult {
  roomId: string;
  roomDetails: RoomDetails;
  accessStatus: 'allowed';
}

// =====================================================
// ROOM CONTEXT
// =====================================================

export const RoomContext =
  createContext<RoomContextValue | null>(null);
