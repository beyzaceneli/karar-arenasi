import type { ReactNode } from 'react';

import {
  Navigate,
  useNavigate,
} from 'react-router-dom';

import {
  ArrowLeft,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';

import Button from '../../components/Button';

import {
  useActiveRoom,
} from '../../features/multiplayer/hooks/useActiveRoom';

import { ROUTES } from '../route.constants';

// =====================================================
// COMPONENT PROPS
// =====================================================

interface NoActiveRoomGuardProps {
  children: ReactNode;
}

// =====================================================
// NO ACTIVE ROOM GUARD
// =====================================================

export default function NoActiveRoomGuard({
  children,
}: NoActiveRoomGuardProps) {
  const navigate = useNavigate();

  const {
    status,
    isLoading,
    isLeaving,
    hasActiveRoom,
    canCreateOrJoinRoom,
    error,
    refresh,
  } = useActiveRoom({ autoRefresh: false });

  // ===================================================
  // 1. ACTIVE ROOM EXISTS
  // ===================================================

  if (hasActiveRoom) {
    return (
      <Navigate
        to={ROUTES.ONLINE}
        replace
      />
    );
  }

  // ===================================================
  // 2. ACCESS ALLOWED
  // ===================================================

  if (canCreateOrJoinRoom) {
    return <>{children}</>;
  }

  // ===================================================
  // 3. LOADING STATE
  // ===================================================

  if (
    isLoading ||
    isLeaving ||
    status === 'loading'
  ) {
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
              flex size-16 items-center
              justify-center rounded-2xl
              border-2 border-[#20202A]
              bg-[#F0E7FF]
            "
          >
            <LoaderCircle
              size={32}
              className="
                animate-spin text-[#7C3AED]
                motion-reduce:animate-none
              "
              aria-hidden="true"
            />
          </div>

          <h1 className="text-xl font-extrabold">
            Oda Bilgilerin Kontrol Ediliyor
          </h1>

          <p
            className="
              text-sm leading-relaxed
              text-[#66616E]
            "
          >
            Mevcut oda üyeliğin doğrulanıyor.
            Lütfen kısa bir süre bekle.
          </p>
        </section>
      </main>
    );
  }

  // ===================================================
  // 4. ERROR OR UNVERIFIED ACCESS
  // ===================================================

  function handleRetry(): void {
    void refresh();
  }

  function handleBack(): void {
    navigate(ROUTES.ONLINE, {
      replace: true,
    });
  }

  return (
    <main
      className="
        flex min-h-dvh items-center
        justify-center bg-[#FFF9F0] p-4
      "
    >
      <section
        aria-labelledby="room-access-error-title"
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
          <TriangleAlert
            size={32}
            aria-hidden="true"
          />
        </div>

        <h1
          id="room-access-error-title"
          className="text-xl font-extrabold"
        >
          Oda Bilgilerin Doğrulanamadı
        </h1>

        <p
          role="alert"
          className="
            wrap-anywhere text-sm
            leading-relaxed text-[#66616E]
          "
        >
          {error?.message ??
            'Mevcut oda üyeliğin kontrol edilemedi. Lütfen tekrar dene.'}
        </p>

        <p
          className="
            rounded-lg bg-[#FFF1C9]
            p-3 text-xs leading-relaxed
            text-[#66616E]
          "
        >
          Oda üyeliğin doğrulanmadan yeni bir
          oda oluşturamaz veya başka bir
          odaya katılamazsın.
        </p>

        <div className="flex w-full flex-col gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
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
