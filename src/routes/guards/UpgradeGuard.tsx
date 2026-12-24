
import type { ReactNode } from 'react';

import { Navigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth';

import { ROUTES } from '../route.constants';

import AuthLoading from './AuthLoading';

interface UpgradeGuardProps {
  children: ReactNode;
}

function UpgradeGuard({
  children,
}: UpgradeGuardProps) {
  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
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

  return <>{children}</>;
}

export default UpgradeGuard;
