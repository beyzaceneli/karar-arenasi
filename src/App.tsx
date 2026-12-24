
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import ModeSelectionPage from './pages/ModeSelectionPage';
import SoloGamePage from './pages/SoloGamePage';
import AuthPage from './pages/AuthPage';
import OnlineHomePage from './pages/OnlineHomePage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import UpgradeAccountPage from './pages/UpgradeAccountPage';
import NotFoundPage from './pages/NotFoundPage';

import AuthGuard from './routes/guards/AuthGuard';
import GuestGuard from './routes/guards/GuestGuard';
import RecoveryGuard from './routes/guards/RecoveryGuard';
import UpgradeGuard from './routes/guards/UpgradeGuard';

import { useAuth } from './features/auth/hooks/useAuth';

import { ROUTES } from './routes/route.constants';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
  } = useAuth();

  const goHome = () => {
    navigate(ROUTES.HOME);
  };

  const goSolo = () => {
    navigate(ROUTES.SOLO);
  };

  const goOnline = () => {
    navigate(ROUTES.ONLINE);
  };

  const goAuth = () => {
    navigate(ROUTES.AUTH);
  };

  const goPasswordRecovery = () => {
    navigate(ROUTES.RESET_PASSWORD);
  };

  const goUpgradeAccount = () => {
    navigate(ROUTES.UPGRADE_ACCOUNT);
  };

  const handleAuthSuccess = () => {
    navigate(ROUTES.ONLINE, {
      replace: true,
    });
  };

  const handleLogout = () => {
    navigate(ROUTES.AUTH, {
      replace: true,
    });
  };

  const handlePasswordResetSuccess = () => {
    navigate(ROUTES.AUTH, {
      replace: true,
    });
  };

  const handleUpgradeSuccess = () => {
    navigate(ROUTES.ONLINE, {
      replace: true,
    });
  };

  if (
    !isLoading &&
    isAuthenticated &&
    isPasswordRecovery &&
    location.pathname !== ROUTES.RESET_PASSWORD
  ) {
    return (
      <Navigate
        to={ROUTES.RESET_PASSWORD}
        replace
      />
    );
  }

  return (
    <div className="min-h-dvh w-full min-w-0 bg-background">
      <Routes>
        <Route
          path={ROUTES.HOME}
          element={
            <ModeSelectionPage
              onSoloPlay={goSolo}
              onOnlinePlay={goOnline}
            />
          }
        />

        <Route
          path={ROUTES.SOLO}
          element={
            <SoloGamePage
              onGoHome={goHome}
            />
          }
        />

        <Route
          path={ROUTES.AUTH}
          element={
            <GuestGuard>
              <AuthPage
                onBack={goHome}
                onSuccess={handleAuthSuccess}
                onPasswordRecovery={goPasswordRecovery}
                onUpgradeAccount={goUpgradeAccount}
              />
            </GuestGuard>
          }
        />

        <Route
          path={ROUTES.ONLINE}
          element={
            <AuthGuard>
              <OnlineHomePage
                onBack={goHome}
                onLogin={goAuth}
                onLogout={handleLogout}
                onUpgradeAccount={goUpgradeAccount}
                onPasswordRecovery={goPasswordRecovery}
              />
            </AuthGuard>
          }
        />

        <Route
          path={ROUTES.RESET_PASSWORD}
          element={
            <RecoveryGuard>
              <ResetPasswordPage
                onLogin={handlePasswordResetSuccess}
              />
            </RecoveryGuard>
          }
        />

        <Route
          path={ROUTES.UPGRADE_ACCOUNT}
          element={
            <UpgradeGuard>
              <UpgradeAccountPage
                onBack={goOnline}
                onSuccess={handleUpgradeSuccess}
              />
            </UpgradeGuard>
          }
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Routes>
    </div>
  );
}

export default App;
