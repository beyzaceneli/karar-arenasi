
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

import CreateRoomPage from './pages/CreateRoomPage';
import JoinRoomPage from './pages/JoinRoomPage';

import AuthGuard from './routes/guards/AuthGuard';
import GuestGuard from './routes/guards/GuestGuard';
import RecoveryGuard from './routes/guards/RecoveryGuard';
import UpgradeGuard from './routes/guards/UpgradeGuard';

import { useAuth } from './features/auth/hooks/useAuth';

import { ROUTES } from './routes/route.constants';

import {
  getAuthReturnPath,
  getRoomCodeFromSearch,
} from './routes/route.utils';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
  } = useAuth();

  function goHome() {
    navigate(ROUTES.HOME);
  }

  function goSolo() {
    navigate(ROUTES.SOLO);
  }

  function goOnline() {
    navigate(ROUTES.ONLINE);
  }

  function goAuth() {
    navigate(ROUTES.AUTH);
  }

  function goPasswordRecovery() {
    navigate(ROUTES.RESET_PASSWORD);
  }

  function goUpgradeAccount() {
    navigate(ROUTES.UPGRADE_ACCOUNT);
  }

  function goCreateRoom() {
    navigate(ROUTES.CREATE_ROOM);
  }

  function goJoinRoom() {
    navigate(ROUTES.JOIN_ROOM);
  }

  function handleAuthSuccess() {
    const returnPath = getAuthReturnPath(
      location.search,
    );

    navigate(returnPath, {
      replace: true,
    });
  }

  function handleLogout() {
    navigate(ROUTES.AUTH, {
      replace: true,
    });
  }

  function handlePasswordResetSuccess() {
    navigate(ROUTES.AUTH, {
      replace: true,
    });
  }

  function handleUpgradeSuccess() {
    navigate(ROUTES.ONLINE, {
      replace: true,
    });
  }

  const initialRoomCode = getRoomCodeFromSearch(
    location.search,
  );

  // Şifre kurtarma işlemi devam ederken
  // diğer sayfalara geçişi engelle.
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
    <div className="min-h-dvh bg-[#FFF9F0] text-[#20202A]">
      <Routes>
        {/* Ana menü */}
        <Route
          path={ROUTES.HOME}
          element={
            <ModeSelectionPage
              onSoloPlay={goSolo}
              onOnlinePlay={goOnline}
            />
          }
        />

        {/* Tek kişilik oyun */}
        <Route
          path={ROUTES.SOLO}
          element={
            <SoloGamePage
              onGoHome={goHome}
            />
          }
        />

        {/* Authentication */}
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

        {/* Online Arena */}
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
                onCreateRoom={goCreateRoom}
                onJoinRoom={goJoinRoom}
              />
            </AuthGuard>
          }
        />

        {/* Oda oluşturma */}
        <Route
          path={ROUTES.CREATE_ROOM}
          element={
            <AuthGuard>
              <CreateRoomPage
                onBack={goOnline}
              />
            </AuthGuard>
          }
        />

        {/* Odaya katılma */}
        <Route
          path={ROUTES.JOIN_ROOM}
          element={
            <AuthGuard>
              <JoinRoomPage
                key={initialRoomCode}
                initialRoomCode={initialRoomCode}
                onBack={goOnline}
              />
            </AuthGuard>
          }
        />

        {/* Şifre sıfırlama */}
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

        {/* Misafir hesabını üyeliğe dönüştürme */}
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

        {/* 404 */}
        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Routes>
    </div>
  );
}

export default App;
