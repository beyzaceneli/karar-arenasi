
import { useContext } from 'react';

import {
  RoomContext,
} from '../context/RoomContext';

import type {
  RoomContextValue,
} from '../context/RoomContext';

// =====================================================
// USE ROOM
// =====================================================

export function useRoom(): RoomContextValue {
  const context = useContext(RoomContext);

  if (!context) {
    throw new Error(
      'useRoom must be used within a RoomGuard.',
    );
  }

  return context;
}
