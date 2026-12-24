
import type { ReactNode } from 'react';

import { Navigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth';

import { ROUTES } from '../route.constants';

import AuthLoading from './AuthLoading';

interface AuthGuardProps {
  children: ReactNode;
}

function AuthGuard({
  children,
}: AuthGuardProps) {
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
    return (
      <Navigate
        to={ROUTES.AUTH}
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

export default AuthGuard;
