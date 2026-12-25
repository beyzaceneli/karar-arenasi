
import type { ReactNode } from 'react';

import {
  Navigate,
  useLocation,
} from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth';

import { ROUTES } from '../route.constants';

import {
  getAuthReturnPath,
} from '../route.utils';

import AuthLoading from './AuthLoading';

interface GuestGuardProps {
  children: ReactNode;
}

export default function GuestGuard({
  children,
}: GuestGuardProps) {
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

  const returnPath = getAuthReturnPath(
    location.search,
  );

  return (
    <Navigate
      to={returnPath}
      replace
    />
  );
}
