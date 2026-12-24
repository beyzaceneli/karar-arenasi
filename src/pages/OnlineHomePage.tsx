
import { useRef, useState } from 'react';

import {
  Users,
  UserRound,
  UserRoundCheck,
  ArrowLeft,
  ArrowRight,
  LogOut,
  PlusCircle,
  DoorOpen,
  LoaderCircle,
  ShieldAlert,
  Info,
} from 'lucide-react';

import Button from '../components/Button';
import ConfirmModal from '../components/ConfirmModal';

import { useAuth } from
  '../features/auth/hooks/useAuth';

import { authService } from
  '../features/auth/services/auth.service';

import { getAuthErrorMessage } from
  '../features/auth/utils/auth.errors';

interface OnlineHomePageProps {
  onBack: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onUpgradeAccount: () => void;
  onPasswordRecovery: () => void;
}

function OnlineHomePage({
  onBack,
  onLogin,
  onLogout,
  onUpgradeAccount,
  onPasswordRecovery,
}: OnlineHomePageProps) {
  const {
    isLoading,
    isAuthenticated,
    isGuest,
    isMember,
    isPasswordRecovery,
    isUpgradingGuest,
    username,
  } = useAuth();

  const [isLogoutModalOpen, setIsLogoutModalOpen] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [formError, setFormError] =
    useState('');

  const loggingOutRef = useRef(false);

  function handleOpenLogoutModal() {
    if (loggingOutRef.current) return;

    setFormError('');
    setIsLogoutModalOpen(true);
  }

  function handleCloseLogoutModal() {
    if (loggingOutRef.current) return;

    setIsLogoutModalOpen(false);
  }

  async function handleLogout() {
    if (loggingOutRef.current) return;

    loggingOutRef.current = true;

    setIsLoggingOut(true);
    setIsLogoutModalOpen(false);
    setFormError('');

    let succeeded = false;

    try {
      const { error } =
        await authService.logout();

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      succeeded = true;
    } catch (error) {
      setFormError(
        getAuthErrorMessage(error)
      );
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
        role="status"
        aria-busy="true"
        className="mx-auto flex w-full
        max-w-md flex-col items-center
        justify-center px-4 py-16
        text-center"
      >
        <LoaderCircle
          className="mb-5 size-12
          animate-spin text-primary
          motion-reduce:animate-none"
          aria-hidden="true"
        />

        <h1 className="text-xl font-bold">
          {isLoggingOut
            ? 'Oturumun Kapatılıyor...'
            : 'Oturumun Kontrol Ediliyor...'}
        </h1>

        <p className="mt-2 text-sm text-muted">
          Lütfen biraz bekle.
        </p>
      </main>
    );
  }

  if (isPasswordRecovery) {
    return (
      <main
        className="mx-auto w-full
        max-w-md px-4 py-10"
      >
        <div
          className="rounded-2xl border-2
          border-ink bg-surface p-6
          text-center"
        >
          <ShieldAlert
            className="mx-auto mb-4
            size-12 text-primary"
            aria-hidden="true"
          />

          <h1 className="text-xl font-bold">
            Şifre Kurtarma İşlemi
          </h1>

          <p className="my-4 text-sm text-muted">
            Arenaya devam etmeden önce
            şifre kurtarma işlemini tamamla.
          </p>

          <Button
            variant="primary"
            fullWidth
            onClick={onPasswordRecovery}
          >
            Şifremi Oluştur
          </Button>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main
        className="mx-auto w-full
        max-w-md px-4 py-10"
      >
        <div
          className="rounded-2xl border-2
          border-ink bg-surface p-6
          text-center
          shadow-[4px_4px_0_0_#20202a]"
        >
          <ShieldAlert
            className="mx-auto mb-4
            size-12 text-primary"
            aria-hidden="true"
          />

          <h1 className="text-xl font-bold">
            Oturum Açman Gerekiyor
          </h1>

          <p className="my-4 text-sm text-muted">
            Online arenaya katılmak için
            giriş yapabilir veya misafir
            olarak devam edebilirsin.
          </p>

          <div className="space-y-3">
            <Button
              variant="primary"
              fullWidth
              onClick={onLogin}
            >
              Giriş Yap
            </Button>

            <Button
              variant="outline"
              fullWidth
              onClick={onBack}
            >
              Ana Sayfaya Dön
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const accountLabel = isUpgradingGuest
    ? 'Üyelik işlemi devam ediyor'
    : isGuest
      ? 'Misafir oyuncu'
      : isMember
        ? 'Kalıcı üye'
        : 'Hesap durumu doğrulanamadı';

  const canUpgrade =
    isGuest || isUpgradingGuest;

  const logoutDescription = isUpgradingGuest
    ? 'Üyelik işlemin henüz tamamlanmadı. Çıkış yaparsan mevcut hesabına tekrar erişmekte zorlanabilirsin.'
    : isGuest
      ? 'Misafir hesabından çıkış yaptığında mevcut hesabına tekrar erişemeyebilirsin. Çıkış yapmadan önce hesabını kalıcı üyeliğe dönüştürebilirsin.'
      : 'Mevcut oturumun kapatılacak. E-posta adresin ve şifrenle tekrar giriş yapabilirsin.';

  return (
    <main
      className="mx-auto w-full max-w-4xl
      px-4 py-8 sm:px-6 sm:py-10"
    >
      {/* Back Navigation */}
      <button
        type="button"
        onClick={onBack}
        className="mb-6 flex min-h-11
        items-center gap-2 text-sm
        font-bold text-primary
        hover:underline"
      >
        <ArrowLeft
          size={20}
          aria-hidden="true"
        />

        Ana Sayfaya Dön
      </button>

      {/* Hero Section */}
      <section
        aria-labelledby="online-hero-title"
        className="mb-8 text-center"
      >
        <div
          className="mx-auto mb-5 flex
          size-20 items-center justify-center
          rounded-2xl border-2 border-ink
          bg-soft-mint
          shadow-[4px_4px_0_0_#20202a]"
        >
          <Users
            className="size-10 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1
          id="online-hero-title"
          className="text-3xl font-bold
          sm:text-4xl"
        >
          Online Arena
        </h1>

        <p
          className="mx-auto mt-3 max-w-lg
          text-sm text-muted sm:text-base"
        >
          Arkadaşlarınla birlikte karar
          vermeye hazır mısın?
        </p>
      </section>

      {/* Account Card */}
      <section
        aria-labelledby="account-title"
        className="mb-8 rounded-2xl
        border-2 border-ink bg-surface p-5
        shadow-[4px_4px_0_0_#20202a]
        sm:p-6"
      >
        <div
          className="flex flex-wrap
          items-center justify-between gap-4"
        >
          <div
            className="flex min-w-0
            flex-1 items-center gap-3"
          >
            <div
              className="flex size-14
              shrink-0 items-center
              justify-center rounded-xl
              border-2 border-ink
              bg-soft-purple"
            >
              {isMember ? (
                <UserRoundCheck
                  className="size-7 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <UserRound
                  className="size-7 text-primary"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="min-w-0">
              <h2
                id="account-title"
                className="break-words
                text-lg font-bold"
              >
                Hoş geldin, {username ?? 'Oyuncu'}!
              </h2>

              <p className="mt-1 text-sm text-muted">
                {accountLabel}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenLogoutModal}
          >
            <span
              className="flex items-center gap-2"
            >
              <LogOut
                size={16}
                aria-hidden="true"
              />

              Çıkış Yap
            </span>
          </Button>
        </div>

        {canUpgrade && (
          <div
            className="mt-5 rounded-xl
            border border-ink/15
            bg-soft-yellow p-4"
          >
            <h3 className="font-bold">
              {isUpgradingGuest
                ? 'Üyeliğini Tamamla'
                : 'Arenada Kalıcı Ol!'}
            </h3>

            <p
              className="mb-4 mt-2
              text-sm text-muted"
            >
              {isUpgradingGuest
                ? 'Başlattığın hesap dönüşümüne devam et.'
                : 'Misafir hesabını kalıcı üyeliğe dönüştür ve hesabına tekrar erişebil.'}
            </p>

            <Button
              variant="secondary"
              fullWidth
              onClick={onUpgradeAccount}
            >
              <span
                className="flex items-center
                justify-center gap-2"
              >
                {isUpgradingGuest
                  ? 'Üyeliğe Devam Et'
                  : 'Hesabımı Yükselt'}

                <ArrowRight
                  size={18}
                  aria-hidden="true"
                />
              </span>
            </Button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-xl
            border-2 border-red-500
            bg-soft-pink p-3
            text-sm font-semibold text-red-800"
          >
            {formError}
          </div>
        )}
      </section>

      {/* Room Actions */}
      <section aria-labelledby="room-actions-title">
        <h2
          id="room-actions-title"
          className="mb-5 text-center
          text-xl font-bold sm:text-2xl"
        >
          Arenaya Nasıl Katılmak İstersin?
        </h2>

        <div
          className="grid grid-cols-1
          gap-6 sm:grid-cols-2"
        >
          {/* Create Room */}
          <article
            className="flex flex-col
            rounded-2xl border-2 border-ink
            bg-soft-purple p-5
            shadow-[4px_4px_0_0_#20202a]
            sm:p-6"
          >
            <div
              className="mb-5 flex size-14
              items-center justify-center
              rounded-xl border-2 border-ink
              bg-surface"
            >
              <PlusCircle
                className="size-8 text-primary"
                aria-hidden="true"
              />
            </div>

            <h3 className="text-xl font-bold">
              Oda Oluştur
            </h3>

            <p
              className="mb-6 mt-3
              text-sm leading-relaxed
              text-muted"
            >
              Kendi ar enanı kur,
              oyun kurallarını belirle
              ve arkadaşlarını davet et.
            </p>

            <div className="mt-auto">
              <Button
                variant="primary"
                fullWidth
                disabled
              >
                Çok Yakında
              </Button>
            </div>
          </article>

          {/* Join Room */}
          <article
            className="flex flex-col
            rounded-2xl border-2 border-ink
            bg-soft-mint p-5
            shadow-[4px_4px_0_0_#20202a]
            sm:p-6"
          >
            <div
              className="mb-5 flex size-14
              items-center justify-center
              rounded-xl border-2 border-ink
              bg-surface"
            >
              <DoorOpen
                className="size-8 text-primary"
                aria-hidden="true"
              />
            </div>

            <h3 className="text-xl font-bold">
              Odaya Katıl
            </h3>

            <p
              className="mb-6 mt-3
              text-sm leading-relaxed
              text-muted"
            >
              Arkadaşından aldığın davet
              koduyla mevcut bir oyun
              odasına katıl.
            </p>

            <div className="mt-auto">
              <Button
                variant="secondary"
                fullWidth
                disabled
              >
                Çok Yakında
              </Button>
            </div>
          </article>
        </div>
      </section>

      {/* Development Information */}
      <div
        className="mt-8 flex items-start
        gap-3 rounded-xl border
        border-ink/15 bg-surface p-4"
      >
        <Info
          size={20}
          className="shrink-0 text-primary"
          aria-hidden="true"
        />

        <p className="text-sm text-muted">
          Online oda sistemi geliştirme
          aşamasında. Şimdilik hesabını
          oluşturabilir ve yönetebilirsin.
        </p>
      </div>

      {/* Logout Confirmation */}
      {/* Logout Confirmation */}
<ConfirmModal
  isOpen={isLogoutModalOpen}
  onCancel={handleCloseLogoutModal}
  onConfirm={handleLogout}
  title="Çıkış yapmak istiyor musun?"
  description={logoutDescription}
  confirmText="Çıkış Yap"
  cancelText="Vazgeç"
/>
    </main>
  );
}

export default OnlineHomePage;
