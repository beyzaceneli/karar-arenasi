
import { supabase } from '../../../lib/supabase';

import type {
  AuthState,
} from '../types/auth.types';

type Listener = () => void;

let state: AuthState = {
  user: null,
  session: null,
  isLoading: true,
  isPasswordRecovery: false,
};

const listeners = new Set<Listener>();

function notifyListeners() {
  listeners.forEach((listener) => {
    listener();
  });
}

export function getAuthSnapshot(): AuthState {
  return state;
}

export function subscribeToAuth(
  listener: Listener
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

const {
  data: { subscription },
} = supabase.auth.onAuthStateChange(
  (event, session) => {
    const user = session?.user ?? null;

    const isSameUser =
      user !== null &&
      state.user?.id === user.id;

    const isSameAccessToken =
      session !== null &&
      state.session?.access_token ===
        session.access_token;

    const canPreserveRecovery =
      state.isPasswordRecovery &&
      isSameUser &&
      (
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'INITIAL_SESSION' ||
        (
          event === 'SIGNED_IN' &&
          isSameAccessToken
        )
      );

    const isPasswordRecovery =
      session !== null &&
      event !== 'SIGNED_OUT' &&
      (
        event === 'PASSWORD_RECOVERY' ||
        canPreserveRecovery
      );

    state = {
      user,
      session,
      isLoading: false,
      isPasswordRecovery,
    };

    notifyListeners();
  }
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    subscription.unsubscribe();
    listeners.clear();
  });
}
