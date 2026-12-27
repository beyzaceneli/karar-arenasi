
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

import type { ReactNode } from 'react';

import {
  getAuthSnapshot,
  subscribeToAuth,
} from '../store/auth.session.store';

import { AuthContext } from './AuthContext';

import type {
  AuthContextValue,
} from './AuthContext';

import type {
  GuestUpgradeState,
  GuestUpgradeStatus,
} from '../types/auth.types';

import {
  loadGuestUpgrade,
  matchesGuestUpgrade,
  saveGuestUpgrade,
  clearGuestUpgrade,
} from '../utils/auth.storage';

import {
  validateEmail,
} from '../utils/auth.validation';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const state = useSyncExternalStore(
    subscribeToAuth,
    getAuthSnapshot
  );

  const [guestUpgrade, setGuestUpgrade] =
    useState<GuestUpgradeState | null>(
      loadGuestUpgrade
    );

  useEffect(() => {
    function handleStorageChange() {
      setGuestUpgrade(loadGuestUpgrade());
    }

    window.addEventListener(
      'storage',
      handleStorageChange
    );

    return () => {
      window.removeEventListener(
        'storage',
        handleStorageChange
      );
    };
  }, []);

  const guestUpgradeStatus =
    useMemo<GuestUpgradeStatus>(() => {
      if (!guestUpgrade) {
        return 'idle';
      }

      if (state.isLoading) {
        return 'idle';
      }

      const { user, session } = state;

      if (
        !user ||
        !session ||
        user.id !== guestUpgrade.userId
      ) {
        return 'account_mismatch';
      }

      const isExpectedEmail =
        user.email?.trim().toLowerCase() ===
        guestUpgrade.email.trim().toLowerCase();

      if (
        !isExpectedEmail ||
        !user.email_confirmed_at
      ) {
        return 'awaiting_email_confirmation';
      }

      return 'awaiting_password';
    }, [guestUpgrade, state]);

  const beginGuestUpgrade = useCallback(
    (email: string): boolean => {
      const { user, session } = state;

      if (
        !user ||
        !session ||
        state.isLoading ||
        state.isPasswordRecovery ||
        user.is_anonymous !== true ||
        guestUpgrade !== null ||
        validateEmail(email)
      ) {
        return false;
      }

      const nextUpgrade: GuestUpgradeState = {
        userId: user.id,
        email: email.trim(),
        startedAt: Date.now(),
      };

      const saved =
        saveGuestUpgrade(nextUpgrade);

      if (!saved) {
        return false;
      }

      setGuestUpgrade(nextUpgrade);

      return true;
    },
    [state, guestUpgrade]
  );

  const finishGuestUpgrade = useCallback(
    (): boolean => {
      if (
        guestUpgradeStatus !== 'awaiting_password' ||
        !matchesGuestUpgrade(guestUpgrade, loadGuestUpgrade()) ||
        getAuthSnapshot().user?.id !== guestUpgrade?.userId ||
        getAuthSnapshot().isPasswordRecovery
      ) {
        return false;
      }

      const cleared = clearGuestUpgrade();

      if (!cleared) {
        return false;
      }

      setGuestUpgrade(null);

      return true;
    },
    [guestUpgradeStatus, guestUpgrade]
  );

  const cancelGuestUpgrade = useCallback(
    (
      expectedUpgrade?: GuestUpgradeState
    ): boolean => {
      const storedUpgrade =
        loadGuestUpgrade();

      if (expectedUpgrade) {
        if (
          !storedUpgrade ||
          storedUpgrade.userId !==
            expectedUpgrade.userId ||
          storedUpgrade.email !==
            expectedUpgrade.email ||
          storedUpgrade.startedAt !==
            expectedUpgrade.startedAt
        ) {
          return false;
        }
      }

      const cleared = clearGuestUpgrade();

      if (!cleared) {
        return false;
      }

      setGuestUpgrade(null);

      return true;
    },
    []
  );

  const value = useMemo<AuthContextValue>(() => {
    const { user, session } = state;

    const isAuthenticated =
      user !== null && session !== null;

    const isGuest =
      isAuthenticated &&
      user?.is_anonymous === true;

    const isUpgradingGuest =
      guestUpgrade !== null &&
      isAuthenticated &&
      user?.id === guestUpgrade.userId;

    const isMember =
      isAuthenticated &&
      user?.is_anonymous === false &&
      !isUpgradingGuest;

    const rawUsername =
      user?.user_metadata?.username;

    const username =
      typeof rawUsername === 'string' &&
      rawUsername.trim().length > 0
        ? rawUsername.trim()
        : null;

    return {
      ...state,
      isAuthenticated,
      isGuest,
      isMember,
      username,

      guestUpgrade,
      guestUpgradeStatus,
      isUpgradingGuest,

      beginGuestUpgrade,
      finishGuestUpgrade,
      cancelGuestUpgrade,
    };
  }, [
    state,
    guestUpgrade,
    guestUpgradeStatus,
    beginGuestUpgrade,
    finishGuestUpgrade,
    cancelGuestUpgrade,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
