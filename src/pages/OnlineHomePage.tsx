import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Globe,
  LockKeyhole,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Swords,
  Timer,
  UserRound,
  UserRoundCheck,
  UsersRound,
  LoaderCircle,
} from 'lucide-react';

import Button from '../components/Button';
import ConfirmModal from '../components/ConfirmModal';

import { useAuth } from '../features/auth/hooks/useAuth';
import { authService } from '../features/auth/services/auth.service';
import { getAuthErrorMessage } from '../features/auth/utils/auth.errors';

import OnlineActionCard from '../features/multiplayer/components/OnlineActionCard';
import ActiveRoomCard from '../features/multiplayer/components/ActiveRoomCard';
import LeaveRoomConfirmModal from '../features/multiplayer/components/LeaveRoomConfirmModal';
import { useActiveRoom } from '../features/multiplayer/hooks/useActiveRoom';

interface OnlineHomePageProps {
  onBack: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onUpgradeAccount: () => void;
  onPasswordRecovery: () => void;
  onCreateRoom?: () => void;
  onJoinRoom?: () => void;
  onReturnToRoom?: (roomId: string) => void;
}

const onlineFeatures = [
  {
    icon: UsersRound,
    title: '2–16 Oyuncu',
    description: 'Arkadaşlarınla birlikte oyna.',
  },
  {
    icon: LockKeyhole,
    title: 'Özel Odalar',
    description: 'Sadece davet ettiğin kişiler katılsın.',
  },
  {
    icon: Timer,
    title: 'Canlı Oylama',
    description: 'Aynı anda oy ver, birlikte karar ver.',
  },
];

export default function OnlineHomePage({
  onBack,
  onLogin,
  onLogout,
  onUpgradeAccount,
  onPasswordRecovery,
  onCreateRoom,
  onJoinRoom,
  onReturnToRoom,
}: OnlineHomePageProps) {
  const {
    user,
    isLoading,
    isAuthenticated,
    isGuest,
    isMember,
    isPasswordRecovery,
    isUpgradingGuest,
    username,
  } = useAuth();

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const loggingOutRef = useRef(false);
  const leavingRef = useRef(false);
  const [leaveTarget, setLeaveTarget] = useState<{
    userId: string;
    roomId: string;
    roomSnapshot: object;
  } | null>(null);

  const {
    activeRoom,
    status: activeRoomStatus,
    error: activeRoomError,
    leaveError,
    isLoading: isActiveRoomLoading,
    isLeaving,
    canCreateOrJoinRoom,
    canLeaveRoom,
    isHost,
    refresh,
    leaveRoom,
    clearLeaveError,
  } = useActiveRoom();

  const isLeaveModalOpen = Boolean(
    leaveTarget && user && activeRoom &&
    leaveTarget.userId === user.id &&
    leaveTarget.roomId === activeRoom.id &&
    leaveTarget.roomSnapshot === activeRoom &&
    canLeaveRoom && !isLoggingOut && !isLogoutModalOpen
  );

  function handleOpenLeaveModal() {
    if (!user || !activeRoom || !canLeaveRoom ||
        leavingRef.current || loggingOutRef.current) return;
    clearLeaveError();
    setLeaveTarget({ userId: user.id, roomId: activeRoom.id, roomSnapshot: activeRoom });
  }

  async function handleLeaveRoom() {
    if (!isLeaveModalOpen || leavingRef.current || loggingOutRef.current) return;
    leavingRef.current = true;
    setLeaveTarget(null);
    try {
      await leaveRoom();
    } finally {
      leavingRef.current = false;
    }
  }

  const accountLabel = isUpgradingGuest
    ? 'Hesap Dönüşümü Devam Ediyor'
    : isGuest
      ? 'Misafir Hesabı'
      : isMember
        ? 'Üye Hesabı'
        : 'Kullanıcı Hesabı';

  async function handleLogout() {
    if (loggingOutRef.current || leavingRef.current || isLeaving) return;

    loggingOutRef.current = true;
    setIsLoggingOut(true);
    setLogoutError(null);
    setIsLogoutModalOpen(false);

    let succeeded = false;

    try {
      const { error } = await authService.logout();

      if (error) {
        setLogoutError(getAuthErrorMessage(error));
      } else {
        succeeded = true;
      }
    } catch (error) {
      setLogoutError(getAuthErrorMessage(error));
    } finally {
      loggingOutRef.current = false;
      setIsLoggingOut(false);
    }

    if (succeeded) {
      onLogout();
    }
  }

  if (isLoading || isLoggingOut) {
    return (
      <main
        className="
          flex min-h-dvh items-center justify-center
          px-4 text-[#20202A]
        "
      >
        <div
          role="status"
          className="flex flex-col items-center gap-4"
        >
          <LoaderCircle
            size={40}
            className="
              animate-spin text-[#7C3AED]
              motion-reduce:animate-none
            "
            aria-hidden="true"
          />

          <p className="font-bold">
            {isLoggingOut
              ? 'Çıkış yapılıyor...'
              : 'Arena hazırlanıyor...'}
          </p>
        </div>
      </main>
    );
  }

  if (isPasswordRecovery) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <section
          className="
            space-y-5 rounded-2xl border-2
            border-[#20202A] bg-white p-6 text-center
            shadow-[4px_4px_0px_#20202A]
          "
        >
          <ShieldCheck
            size={48}
            className="mx-auto text-[#7C3AED]"
            aria-hidden="true"
          />

          <h1 className="text-2xl font-extrabold">
            Şifre Kurtarma İşlemi
          </h1>

          <p className="text-[#66616E]">
            Devam etmek için şifre sıfırlama işlemini tamamla.
          </p>

          <Button fullWidth onClick={onPasswordRecovery}>
            Şifre Sıfırlamaya Dön
          </Button>
        </section>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <section
          className="
            space-y-5 rounded-2xl border-2
            border-[#20202A] bg-white p-6 text-center
            shadow-[4px_4px_0px_#20202A]
          "
        >
          <UsersRound
            size={48}
            className="mx-auto text-[#7C3AED]"
            aria-hidden="true"
          />

          <h1 className="text-2xl font-extrabold">
            Arenaya Katıl!
          </h1>

          <p className="text-[#66616E]">
            Online oynamak için giriş yap veya misafir olarak katıl.
          </p>

          <Button fullWidth onClick={onLogin}>
            Giriş Yap
          </Button>

          <Button
            variant="outline"
            fullWidth
            onClick={onBack}
          >
            Ana Menüye Dön
          </Button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FFF9F0] text-[#20202A]">
      <header
        className="
          mx-auto flex max-w-5xl items-center
          justify-between gap-3 px-4 py-5 sm:px-6
        "
      >
        <button
          type="button"
          onClick={onBack}
          disabled={isLeaving}
          aria-label="Ana menüye dön"
          className="
            inline-flex min-h-11 items-center gap-2
            rounded-xl border-2 border-[#20202A]
            bg-white px-3 py-2 font-bold
            shadow-[2px_2px_0px_#20202A]
            transition-colors hover:bg-[#F0E7FF]
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-[#7C3AED]
          "
        >
          <ArrowLeft size={20} aria-hidden="true" />

          <span className="hidden sm:inline">
            Ana Menü
          </span>
        </button>

        <span className="text-lg font-extrabold sm:text-xl">
          Karar Arenası
        </span>

        <Swords
          size={28}
          className="shrink-0 text-[#7C3AED]"
          aria-hidden="true"
        />
      </header>

      <main
        className="
          mx-auto flex max-w-3xl flex-col gap-6
          px-4 pb-12 pt-4 sm:gap-8 sm:px-6 sm:pt-8
        "
      >
        {/* Hero */}
        <section className="flex flex-col items-center gap-4 text-center">
          <div
            className="
              flex h-20 w-20 items-center justify-center
              rounded-2xl border-2 border-[#20202A]
              bg-[#F0E7FF]
              shadow-[4px_4px_0px_#20202A]
            "
          >
            <Globe
              size={42}
              strokeWidth={2.2}
              className="text-[#7C3AED]"
              aria-hidden="true"
            />
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Online Arena
          </h1>

          <p
            className="
              max-w-md text-base leading-relaxed
              text-[#66616E] sm:text-lg
            "
          >
            Arkadaşlarınla yarış, seçenekleri kapıştır
            ve birlikte karar ver!
          </p>
        </section>

        {/* Kullanıcı kartı */}
        <section
          aria-label="Hesap bilgileri"
          className="
            rounded-2xl border-2 border-[#20202A]
            bg-white p-4
            shadow-[3px_3px_0px_#20202A]
            sm:p-5
          "
        >
          <div className="flex items-center gap-3 sm:gap-4">
            <div
              className={`
                flex h-12 w-12 shrink-0 items-center
                justify-center rounded-xl
                border-2 border-[#20202A]
                sm:h-14 sm:w-14
                ${isGuest ? 'bg-[#FFF1C9]' : 'bg-[#F0E7FF]'}
              `}
            >
              {isMember ? (
                <UserRoundCheck
                  size={28}
                  aria-hidden="true"
                />
              ) : (
                <UserRound size={28} aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="break-words text-lg font-extrabold">
                {username ?? 'Oyuncu'}
              </p>

              <span
                className={`
                  mt-1 inline-block rounded-md px-2 py-1
                  text-xs font-bold
                  ${
                    isMember
                      ? 'bg-[#DDF8EA] text-[#166534]'
                      : 'bg-[#FFF1C9] text-[#854D0E]'
                  }
                `}
              >
                {accountLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setLogoutError(null);
                setIsLogoutModalOpen(true);
              }}
              disabled={isLeaving}
              aria-label="Çıkış yap"
              className="
                inline-flex min-h-11 shrink-0
                items-center gap-2 rounded-xl
                border-2 border-[#20202A]
                bg-white px-3 py-2 font-bold
                transition-colors hover:bg-[#FFE3EC]
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-[#7C3AED]
              "
            >
              <LogOut size={20} aria-hidden="true" />

              <span className="hidden sm:inline">
                Çıkış Yap
              </span>
            </button>
          </div>

          {logoutError && (
            <p
              role="alert"
              className="
                mt-4 rounded-lg border border-red-300
                bg-red-50 p-3 text-sm font-medium text-red-700
              "
            >
              {logoutError}
            </p>
          )}

          {(isGuest || isUpgradingGuest) && (
            <div
              className="
                mt-4 flex flex-col gap-3 rounded-xl
                border-2 border-[#20202A]
                bg-[#FFF1C9] p-4
              "
            >
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={24}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <div>
                  <p className="font-extrabold">
                    {isUpgradingGuest
                      ? 'Hesap Dönüşümünü Tamamla'
                      : 'Arenada Kalıcı Ol!'}
                  </p>

                  <p className="mt-1 text-sm text-[#66616E]">
                    {isUpgradingGuest
                      ? 'Başlattığın üyelik işlemini tamamla.'
                      : 'Misafir hesabını kalıcı bir üyeliğe dönüştür.'}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                fullWidth
                disabled={isLeaving}
                onClick={onUpgradeAccount}
              >
                <span className="flex items-center justify-center gap-2">
                  {isUpgradingGuest
                    ? 'İşleme Devam Et'
                    : 'Hesabını Yükselt'}

                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              </Button>
            </div>
          )}
        </section>

        {/* Aktif oda yönetimi */}
        {isActiveRoomLoading && (
          <section role="status" className="flex items-center gap-3 rounded-xl border-2 border-[#20202A] bg-white p-4">
            <LoaderCircle size={24} className="shrink-0 animate-spin text-[#7C3AED] motion-reduce:animate-none" aria-hidden="true" />
            <p className="font-bold">Aktif oda bilgilerin kontrol ediliyor...</p>
          </section>
        )}

        {activeRoomStatus === 'error' && (
          <section className="space-y-3 rounded-xl border border-red-300 bg-red-50 p-4">
            <p role="alert" className="text-sm font-medium text-red-700">
              {activeRoomError?.message ?? 'Aktif oda bilgilerin alınamadı.'}
            </p>
            <Button variant="outline" fullWidth onClick={() => void refresh()} disabled={isLeaving}>
              Tekrar Dene
            </Button>
          </section>
        )}

        {leaveError && (
          <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-700">
            {leaveError.message}
          </p>
        )}

        {activeRoomStatus === 'active' && activeRoom && (
          <ActiveRoomCard
            room={activeRoom}
            isHost={isHost}
            isLeaving={isLeaving}
            canLeaveRoom={canLeaveRoom}
            onReturnToRoom={() => onReturnToRoom?.(activeRoom.id)}
            onLeaveRoom={handleOpenLeaveModal}
          />
        )}

        {/* Online oyun işlemleri */}
        <section aria-labelledby="online-actions-title">
          <h2
            id="online-actions-title"
            className="mb-4 text-xl font-extrabold sm:text-2xl"
          >
            Nasıl oynamak istersin?
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <OnlineActionCard
              title="Oda Oluştur"
              description="
                Kendi arenanı kur, oyun kurallarını
                belirle ve arkadaşlarını davet et.
              "
              icon={PlusCircle}
              variant="yellow"
              disabled={!canCreateOrJoinRoom}
              onClick={onCreateRoom}
            />

            <OnlineActionCard
              title="Odaya Katıl"
              description="
                Arkadaşından aldığın davet koduyla
                arenaya katıl ve oylamaya başla.
              "
              icon={UsersRound}
              variant="pink"
              disabled={!canCreateOrJoinRoom}
              onClick={onJoinRoom}
            />
          </div>
        </section>

        {/* Online oyun özellikleri */}
        <section
          aria-labelledby="online-features-title"
          className="
            rounded-2xl border-2 border-[#20202A]
            bg-[#DDF8EA] p-5
            shadow-[3px_3px_0px_#20202A]
            sm:p-6
          "
        >
          <h2
            id="online-features-title"
            className="mb-5 text-lg font-extrabold"
          >
            Online Arena'da seni neler bekliyor?
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {onlineFeatures.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-start gap-3 sm:flex-col"
                >
                  <div
                    className="
                      flex h-10 w-10 shrink-0 items-center
                      justify-center rounded-lg
                      border-2 border-[#20202A] bg-white
                    "
                  >
                    <Icon size={21} aria-hidden="true" />
                  </div>

                  <div>
                    <h3 className="font-extrabold">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-[#66616E]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="py-2 text-center">
          <p className="text-sm font-medium text-[#66616E]">
            Kararsızlıkları turnuvaya dönüştür!
          </p>
        </footer>
      </main>

      <LeaveRoomConfirmModal
        isOpen={isLeaveModalOpen}
        room={activeRoom}
        isHost={isHost}
        isLeaving={isLeaving}
        canLeaveRoom={canLeaveRoom}
        onConfirm={() => void handleLeaveRoom()}
        onCancel={() => setLeaveTarget(null)}
      />

      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Çıkış Yap"
        description={
          isUpgradingGuest
            ? 'Hesap dönüşüm işlemin henüz tamamlanmadı. Çıkış yaparsan işleme devam etmekte sorun yaşayabilirsin. Çıkış yapmak istediğine emin misin?'
            : isGuest
              ? 'Çıkış yaptığında mevcut misafir hesabına tekrar erişemeyebilirsin. Çıkış yapmak istediğine emin misin?'
              : 'Hesabından çıkış yapmak istediğine emin misin? E-posta ve şifrenle tekrar giriş yapabilirsin.'
        }
        confirmText="Çıkış Yap"
        cancelText="Vazgeç"
        onConfirm={handleLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />
    </div>
  );
}
