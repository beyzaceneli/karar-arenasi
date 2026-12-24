
import type { ReactNode } from 'react';

import { useAuth } from '../../features/auth/hooks/useAuth';

import AuthLoading from './AuthLoading';

interface RecoveryGuardProps {
  children: ReactNode;
}

function RecoveryGuard({
  children,
}: RecoveryGuardProps) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoading />;
  }

  return <>{children}</>;
}

export default RecoveryGuard;
