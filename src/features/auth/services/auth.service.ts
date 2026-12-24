
import { supabase } from '../../../lib/supabase';

import type {
  LoginCredentials,
  RegisterCredentials,
  GuestCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  UpgradeGuestEmailCredentials,
  UpgradeGuestPasswordCredentials,
} from '../types/auth.types';
import {
  ROUTES,
} from '../../../routes/route.constants';
export const authService = {
  async register({
    username,
    email,
    password,
  }: RegisterCredentials) {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
        },
        emailRedirectTo:
  `${window.location.origin}${ROUTES.AUTH}`,
      },
    });
  },

  async login({
    email,
    password,
  }: LoginCredentials) {
    return supabase.auth.signInWithPassword({
      email,
      password,
    });
  },

  async loginAsGuest({
    username,
  }: GuestCredentials) {
    return supabase.auth.signInAnonymously({
      options: {
        data: {
          username,
        },
      },
    });
  },

  async logout() {
    return supabase.auth.signOut({
      scope: 'local',
    });
  },

  async getSession() {
    return supabase.auth.getSession();
  },

  async refreshSession() {
  return supabase.auth.refreshSession();
},

  async getUser() {
    return supabase.auth.getUser();
  },

  async forgotPassword({
    email,
  }: ForgotPasswordCredentials) {
    return supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo:
  `${window.location.origin}${ROUTES.RESET_PASSWORD}`,
      }
    );
  },

  async resetPassword({
    password,
  }: ResetPasswordCredentials) {
    return supabase.auth.updateUser({
      password,
    });
  },

  async upgradeGuestEmail({
    email,
  }: UpgradeGuestEmailCredentials) {
    const { data, error } =
      await supabase.auth.getUser();

    if (error) {
      return {
        data: null,
        error,
      };
    }

    if (
      !data.user ||
      data.user.is_anonymous !== true
    ) {
      return {
        data: null,
        error: {
          code: 'guest_session_required',
        },
      };
    }

    return supabase.auth.updateUser(
      {
        email: email.trim(),
      },
      {
        emailRedirectTo:
  `${window.location.origin}${ROUTES.UPGRADE_ACCOUNT}`,
      }
    );
  },

  async completeGuestUpgrade({
    password,
    expectedUserId,
    expectedEmail,
  }: UpgradeGuestPasswordCredentials) {
    const { data, error } =
      await supabase.auth.getUser();

    if (error) {
      return {
        data: null,
        error,
      };
    }

    const user = data.user;

    if (
      !user ||
      user.id !== expectedUserId
    ) {
      return {
        data: null,
        error: {
          code: 'guest_upgrade_user_mismatch',
        },
      };
    }

    const isExpectedEmail =
      user.email?.trim().toLowerCase() ===
      expectedEmail.trim().toLowerCase();

    if (
      !isExpectedEmail ||
      !user.email_confirmed_at
    ) {
      return {
        data: null,
        error: {
          code: 'guest_upgrade_email_not_verified',
        },
      };
    }

    return supabase.auth.updateUser({
      password,
    });
  },
};
