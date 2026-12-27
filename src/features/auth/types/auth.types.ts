
import type { Session, User } from '@supabase/supabase-js';

export interface LoginCredentials {
  captchaToken?: string;
  email: string;
  password: string;
}

export interface RegisterCredentials {
  captchaToken?: string;
  username: string;
  email: string;
  password: string;
}

export interface GuestCredentials {
  captchaToken?: string;
  username: string;
}

export interface ForgotPasswordCredentials {
  captchaToken?: string;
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