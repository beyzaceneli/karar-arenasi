import { useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../auth/hooks/useAuth';

// Mounted at the room guard, including while the room UI is reconnecting.
export function useRoomHeartbeat(roomId: string | null) {
  const { user, isAuthenticated, isPasswordRecovery } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (!roomId || !userId || !isAuthenticated || isPasswordRecovery) return;
    let disposed = false;
    let pending = false;
    async function beat() {
      if (disposed || pending || !navigator.onLine) return;
      pending = true;
      try {
        await supabase.rpc('heartbeat', { p_room_id: roomId });
      } catch {
        // The server decides expiry; retry on the next tick or online event.
      } finally {
        pending = false;
      }
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') void beat();
    }
    void beat();
    const timer = window.setInterval(() => void beat(), 10000);
    window.addEventListener('online', beat);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('online', beat);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [roomId, userId, isAuthenticated, isPasswordRecovery]);
}
