
import type { ReactNode } from 'react';

import {
  Navigate,
  useLocation,
} from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth';

import { ROUTES } from '../route.constants';

import {
  createAuthRedirectPath,
} from '../route.utils';

import AuthLoading from './AuthLoading';

interface AuthGuardProps {
  children: ReactNode;
}

export default function AuthGuard({
  children,
}: AuthGuardProps) {
  const location = useLocation();

  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
    isUpgradingGuest,
    guestUpgradeStatus,
  } = useAuth();

  if (isLoading) {
    return <AuthLoading />;
  }

  if (!isAuthenticated) {
    const returnPath =
      location.pathname + location.search;

    return (
      <Navigate
        to={createAuthRedirectPath(returnPath)}
        replace
      />
    );
  }

  if (isPasswordRecovery) {
    return (
      <Navigate
        to={ROUTES.RESET_PASSWORD}
        replace
      />
    );
  }

  if (
    isUpgradingGuest &&
    guestUpgradeStatus === 'awaiting_password'
  ) {
    return (
      <Navigate
        to={ROUTES.UPGRADE_ACCOUNT}
        replace
      />
    );
  }

  return <>{children}</>;
}
