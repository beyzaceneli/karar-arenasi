import { useRoomHeartbeat } from '../../features/multiplayer/hooks/useRoomHeartbeat';

import type { ReactNode } from 'react';

import {
  Navigate,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  ArrowLeft,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  WifiOff,
} from 'lucide-react';

import Button from '../../components/Button';

import {
  RoomContext,
} from '../../features/multiplayer/context/RoomContext';

import {
  useRoomRealtime,
} from '../../features/multiplayer/hooks/useRoomRealtime';

import { ROUTES } from '../route.constants';

import {
  isValidRoomId,
} from '../route.utils';

// =====================================================
// COMPONENT PROPS
// =====================================================

interface RoomGuardProps {
  children: ReactNode;
}

// =====================================================
// ROOM GUARD
// =====================================================

export default function RoomGuard({
  children,
}: RoomGuardProps) {
  const navigate = useNavigate();

  const { roomId } = useParams<{
    roomId: string;
  }>();

  const validRoomId = isValidRoomId(roomId)
    ? roomId.toLowerCase()
    : null;

  useRoomHeartbeat(validRoomId);

  const roomState = useRoomRealtime({
    roomId: validRoomId,
    enabled: validRoomId !== null,
  });

  const {
    roomDetails,
    accessStatus,
    connectionStatus,
    isLoading,
    isRefreshing,
    error,
    refresh,
  } = roomState;

  // ===================================================
  // 1. INVALID ROOM ID
  // ===================================================

  if (!validRoomId) {
    return (
      <Navigate
        to={ROUTES.ONLINE}
        replace
      />
    );
  }

  // ===================================================
  // 2. ACCESS DENIED
  // ===================================================

  if (accessStatus === 'denied') {
    return (
      <Navigate
        to={ROUTES.ONLINE}
        replace
      />
    );
  }

  // ===================================================
  // 3. VERIFIED ROOM ACCESS
  // ===================================================

  if (
    accessStatus === 'allowed' &&
    roomDetails !== null &&
    roomDetails.room.id === validRoomId
  ) {
    return (
      <RoomContext.Provider
        value={{
          ...roomState,
          roomId: validRoomId,
          roomDetails,
          accessStatus: 'allowed',
        }}
      >
        {children}
      </RoomContext.Provider>
    );
  }

  // ===================================================
  // 4. CONNECTION STATE
  // ===================================================

  const isOffline =
    connectionStatus === 'disconnected' &&
    !navigator.onLine;

  const isCheckingAccess =
    !isOffline &&
    (isLoading || isRefreshing);

  // ===================================================
  // 5. LOADING STATE
  // ===================================================

  if (isCheckingAccess) {
    return (
      <main
        aria-busy="true"
        className="
          flex min-h-dvh items-center
          justify-center bg-[#FFF9F0] p-4
        "
      >
        <section
          role="status"
          aria-live="polite"
          className="
            flex w-full max-w-md
            flex-col items-center gap-5
            rounded-2xl border-2
            border-[#20202A]
            bg-white p-6 text-center
            shadow-[4px_4px_0px_#20202A]
            sm:p-8
          "
        >
          <div
            className="
              relative flex size-16
              items-center justify-center
              rounded-2xl border-2
              border-[#20202A]
              bg-[#F0E7FF]
            "
          >
            <ShieldCheck
              size={32}
              className="text-[#7C3AED]"
              aria-hidden="true"
            />

            <LoaderCircle
              size={20}
              className="
                absolute -bottom-2 -right-2
                animate-spin rounded-full
                bg-white text-[#7C3AED]
                motion-reduce:animate-none
              "
              aria-hidden="true"
            />
          </div>

          <h1 className="text-xl font-extrabold">
            Oda Erişimin Doğrulanıyor
          </h1>

          <p
            className="
              text-sm leading-relaxed
              text-[#66616E]
            "
          >
            Oda üyeliğin ve erişim izinlerin
            kontrol ediliyor.
            Lütfen kısa bir süre bekle.
          </p>
        </section>
      </main>
    );
  }

  // ===================================================
  // 6. ERROR AND RETRY ACTIONS
  // ===================================================

  function handleRetry(): void {
    void refresh();
  }

  function handleBack(): void {
    navigate(ROUTES.ONLINE, {
      replace: true,
    });
  }

  const errorTitle = isOffline
    ? 'İnternet Bağlantısı Yok'
    : 'Oda Erişimin Doğrulanamadı';

  const errorMessage = isOffline
    ? 'İnternet bağlantını kontrol et. Bağlantı yeniden sağlandığında oda bilgilerin tekrar sorgulanacak.'
    : error?.message ??
      'Oda bilgileri şu anda doğrulanamıyor. Lütfen tekrar dene.';

  // ===================================================
  // 7. ERROR OR UNVERIFIED ACCESS
  // ===================================================

  return (
    <main
      className="
        flex min-h-dvh items-center
        justify-center bg-[#FFF9F0] p-4
      "
    >
      <section
        aria-labelledby="room-guard-error-title"
        className="
          flex w-full max-w-md
          flex-col items-center gap-5
          rounded-2xl border-2
          border-[#20202A]
          bg-white p-6 text-center
          shadow-[4px_4px_0px_#20202A]
          sm:p-8
        "
      >
        <div
          className="
            flex size-16 items-center
            justify-center rounded-2xl
            border-2 border-[#20202A]
            bg-[#FFF1C9]
          "
        >
          {isOffline ? (
            <WifiOff
              size={32}
              aria-hidden="true"
            />
          ) : (
            <TriangleAlert
              size={32}
              aria-hidden="true"
            />
          )}
        </div>

        <h1
          id="room-guard-error-title"
          className="text-xl font-extrabold"
        >
          {errorTitle}
        </h1>

        <p
          role="alert"
          className="
            wrap-anywhere text-sm
            leading-relaxed text-[#66616E]
          "
        >
          {errorMessage}
        </p>

        <p
          className="
            rounded-lg bg-[#F0E7FF]
            p-3 text-xs leading-relaxed
            text-[#66616E]
          "
        >
          Oda üyeliğin yeniden doğrulanana
          kadar oda bilgileri gösterilmeyecek.
        </p>

        <div className="flex w-full flex-col gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isOffline}
            onClick={handleRetry}
          >
            <span
              className="
                flex items-center
                justify-center gap-2
              "
            >
              <RefreshCw
                size={20}
                aria-hidden="true"
              />

              Tekrar Dene
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            fullWidth
            onClick={handleBack}
          >
            <span
              className="
                flex items-center
                justify-center gap-2
              "
            >
              <ArrowLeft
                size={20}
                aria-hidden="true"
              />

              Online Arena'ya Dön
            </span>
          </Button>
        </div>
      </section>
    </main>
  );
}
