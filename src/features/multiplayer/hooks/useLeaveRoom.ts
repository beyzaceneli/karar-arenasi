import { useEffect, useRef, useState } from 'react';
import { roomService } from '../services/room.service';
import type { RoomServiceError } from '../types/multiplayer.types';

export function useLeaveRoom(roomId: string, userId: string | undefined, canLeave: boolean, onSuccess: () => void) {
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState<RoomServiceError | null>(null);
  const scope = useRef<{ pending: boolean } | null>(null);
  useEffect(() => {
    const current = { pending: false };
    scope.current = current;
    return () => { if (scope.current === current) scope.current = null; };
  }, [roomId, userId]);
  async function leaveRoom() {
    const current = scope.current;
    if (!current || current.pending || !userId || !canLeave) return;
    current.pending = true;
    setIsLeaving(true);
    setError(null);
    try {
      const result = await roomService.leaveRoom(roomId);
      if (scope.current !== current) return;
      if (result.success) onSuccess();
      else setError(result.error);
    } catch {
      if (scope.current === current) setError({ code: 'UNKNOWN_ERROR', message: 'Ayrılma işlemi doğrulanamadı. Oda bilgilerini yenile.' });
    } finally {
      current.pending = false;
      if (scope.current === current) setIsLeaving(false);
    }
  }
  return { isLeaving, error, leaveRoom, clearError: () => setError(null) };
}
