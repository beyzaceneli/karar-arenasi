
import type { Session, User } from '@supabase/supabase-js';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}

export interface GuestCredentials {
  username: string;
}

export interface ForgotPasswordCredentials {
  email: string;
}

export interface ResetPasswordCredentials {
  password: string;
}

export interface UpgradeGuestEmailCredentials {
  email: string;
}

export interface UpgradeGuestPasswordCredentials {
  password: string;
  expectedUserId: string;
  expectedEmail: string;
}


export interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isPasswordRecovery: boolean;
}


export type AuthResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

    export interface GuestUpgradeState {
  userId: string;
  email: string;
  startedAt: number;
}

export type GuestUpgradeStatus =
  | 'idle'
  | 'awaiting_email_confirmation'
  | 'awaiting_password'
  | 'account_mismatch';