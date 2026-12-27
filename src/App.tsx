import { lazy, Suspense } from 'react';

import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  Link,
} from 'react-router-dom';

const ModeSelectionPage = lazy(() => import('./pages/ModeSelectionPage'));
const SoloGamePage = lazy(() => import('./pages/SoloGamePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const OnlineHomePage = lazy(() => import('./pages/OnlineHomePage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const UpgradeAccountPage = lazy(() => import('./pages/UpgradeAccountPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const CreateRoomPage = lazy(() => import('./pages/CreateRoomPage'));
const JoinRoomPage = lazy(() => import('./pages/JoinRoomPage'));
const LobbyPage = lazy(() => import('./pages/LobbyPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

import AuthLoading from './routes/guards/AuthLoading';
import AuthGuard from './routes/guards/AuthGuard';
import GuestGuard from './routes/guards/GuestGuard';
import RecoveryGuard from './routes/guards/RecoveryGuard';
import UpgradeGuard from './routes/guards/UpgradeGuard';

import NoActiveRoomGuard from './routes/guards/NoActiveRoomGuard';
import RoomGuard from './routes/guards/RoomGuard';

import { useAuth } from './features/auth/hooks/useAuth';

import type {
  RoomMutationResult,
} from './features/multiplayer/types/multiplayer.types';

import { ROUTES } from './routes/route.constants';

import {
  getAuthReturnPath,
  getRoomCodeFromSearch,
  getRoomPath,
} from './routes/route.utils';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
  } = useAuth();

  // ===================================================
  // NAVIGATION
  // ===================================================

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

  // ===================================================
  // AUTH CALLBACKS
  // ===================================================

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

  // ===================================================
  // ROOM CALLBACKS
  // ===================================================

  function handleRoomEntered(
    room: RoomMutationResult,
  ) {
    navigate(
      getRoomPath(room.roomId),
      {
        replace: true,
      },
    );
  }

  function handleReturnToRoom(
    roomId: string,
  ) {
    navigate(getRoomPath(roomId));
  }

  const initialRoomCode = getRoomCodeFromSearch(
    location.search,
  );

  // ===================================================
  // PASSWORD RECOVERY PROTECTION
  // ===================================================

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

  // ===================================================
  // APPLICATION ROUTES
  // ===================================================

  return (
    <div className="min-h-dvh bg-[#FFF9F0] text-[#20202A]">
      <Suspense fallback={<AuthLoading />}>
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
              <>
              <div className="mx-auto flex max-w-5xl justify-end px-4 pt-3"><Link className="rounded-lg border-2 border-[#20202A] bg-[#F0E7FF] px-4 py-2 font-bold" to={ROUTES.PROFILE}>Profilim</Link></div>
              <OnlineHomePage
                onBack={goHome}
                onLogin={goAuth}
                onLogout={handleLogout}
                onUpgradeAccount={goUpgradeAccount}
                onPasswordRecovery={goPasswordRecovery}
                onCreateRoom={goCreateRoom}
                onJoinRoom={goJoinRoom}
                onReturnToRoom={handleReturnToRoom}
              />
              </>
            </AuthGuard>
          }
        />

        <Route path={ROUTES.PROFILE} element={<AuthGuard><ProfilePage onBack={goOnline} onUpgrade={goUpgradeAccount} /></AuthGuard>} />

        {/* Oda oluşturma */}
        <Route
          path={ROUTES.CREATE_ROOM}
          element={
            <AuthGuard>
              <NoActiveRoomGuard>
                <CreateRoomPage
                  onBack={goOnline}
                  onRoomCreated={handleRoomEntered}
                />
              </NoActiveRoomGuard>
            </AuthGuard>
          }
        />

        {/* Odaya katılma */}
        <Route
          path={ROUTES.JOIN_ROOM}
          element={
            <AuthGuard>
              <NoActiveRoomGuard>
                <JoinRoomPage
                  key={initialRoomCode}
                  initialRoomCode={initialRoomCode}
                  onBack={goOnline}
                  onRoomJoined={handleRoomEntered}
                />
              </NoActiveRoomGuard>
            </AuthGuard>
          }
        />

        {/* Oda / Geçici Lobby */}
        <Route
          path={ROUTES.ROOM}
          element={
            <AuthGuard>
              <RoomGuard key={location.pathname}>
                <LobbyPage
                  onBack={goOnline}
                />
              </RoomGuard>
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
      </Suspense>
    </div>
  );
}

export default App;
