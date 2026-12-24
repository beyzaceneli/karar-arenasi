
import { useState } from 'react';

import {
  ArrowLeft,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react';

import Button from '../components/Button';

import LoginForm from
  '../features/auth/components/LoginForm';

import RegisterForm from
  '../features/auth/components/RegisterForm';

import GuestLoginForm from
  '../features/auth/components/GuestLoginForm';

import ForgotPasswordForm from
  '../features/auth/components/ForgotPasswordForm';

import { useAuth } from
  '../features/auth/hooks/useAuth';

type AuthView =
  | 'login'
  | 'register'
  | 'guest'
  | 'forgot-password';

interface AuthPageProps {
  onBack: () => void;
  onSuccess: () => void;
  onPasswordRecovery: () => void;
  onUpgradeAccount: () => void;
}

function AuthPage({
  onBack,
  onSuccess,
  onPasswordRecovery,
  onUpgradeAccount,
}: AuthPageProps) {
  const {
    isLoading,
    isAuthenticated,
    isPasswordRecovery,
    isUpgradingGuest,
    username,
  } = useAuth();

  const [view, setView] =
    useState<AuthView>('login');

  function showLogin() {
    setView('login');
  }

  if (isLoading) {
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
          Oturumun Kontrol Ediliyor...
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
          text-center
          shadow-[4px_4px_0_0_#20202a]"
        >
          <ShieldCheck
            className="mx-auto mb-4
            size-12 text-primary"
            aria-hidden="true"
          />

          <h1 className="text-xl font-bold">
            Şifre Kurtarma İşlemi
          </h1>

          <p className="my-4 text-sm text-muted">
            Devam etmeden önce şifre
            kurtarma işlemini tamamla.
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

  if (isAuthenticated) {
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
          <div
            className="mx-auto mb-5 flex
            size-20 items-center
            justify-center rounded-2xl
            border-2 border-ink
            bg-soft-mint"
          >
            <ShieldCheck
              className="size-10 text-green-700"
              aria-hidden="true"
            />
          </div>

          <h1 className="break-words text-2xl font-bold">
            Hoş Geldin, {username ?? 'Oyuncu'}!
          </h1>

          <p className="my-4 text-sm text-muted">
            Zaten aktif bir oturumun bulunuyor.
          </p>

          <div className="space-y-3">
            {isUpgradingGuest ? (
              <Button
                variant="primary"
                fullWidth
                onClick={onUpgradeAccount}
              >
                Üyelik İşlemine Devam Et
              </Button>
            ) : (
              <Button
                variant="primary"
                fullWidth
                onClick={onSuccess}
              >
                Arenaya Devam Et
              </Button>
            )}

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

  function renderForm() {
    switch (view) {
      case 'register':
        return (
          <RegisterForm
            onLogin={showLogin}
          />
        );

      case 'guest':
        return (
          <GuestLoginForm
            onSuccess={onSuccess}
            onLogin={showLogin}
          />
        );

      case 'forgot-password':
        return (
          <ForgotPasswordForm
            onLogin={showLogin}
          />
        );

      case 'login':
        return (
          <LoginForm
            onSuccess={onSuccess}
            onRegister={() =>
              setView('register')
            }
            onGuestLogin={() =>
              setView('guest')
            }
            onForgotPassword={() =>
              setView('forgot-password')
            }
          />
        );
    }
  }

  return (
    <main
      className="mx-auto w-full
      max-w-md px-4 py-8 sm:py-10"
    >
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

      {renderForm()}
    </main>
  );
}

export default AuthPage;
