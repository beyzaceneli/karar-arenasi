
import type { ReactNode } from 'react';

import { Navigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth';

import { ROUTES } from '../route.constants';

import AuthLoading from './AuthLoading';

interface GuestGuardProps {
  children: ReactNode;
}

function GuestGuard({
  children,
}: GuestGuardProps) {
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
    return <>{children}</>;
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

  return (
    <Navigate
      to={ROUTES.ONLINE}
      replace
    />
  );
}

export default GuestGuard;
