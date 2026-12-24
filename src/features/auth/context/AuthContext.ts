
import { createContext } from 'react';

import type {
  AuthState,
  GuestUpgradeState,
  GuestUpgradeStatus,
} from '../types/auth.types';

export interface AuthContextValue
  extends AuthState {
  isAuthenticated: boolean;
  isGuest: boolean;
  isMember: boolean;
  username: string | null;

  guestUpgrade: GuestUpgradeState | null;
  guestUpgradeStatus: GuestUpgradeStatus;

  isUpgradingGuest: boolean;

  beginGuestUpgrade: (
    email: string
  ) => boolean;

  finishGuestUpgrade: () => boolean;

  cancelGuestUpgrade: (
  expectedUpgrade?: GuestUpgradeState
) => boolean;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );
