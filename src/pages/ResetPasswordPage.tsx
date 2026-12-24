
import { useRef, useState } from 'react';

import {
  LoaderCircle,
  Link2Off,
} from 'lucide-react';

import Button from '../components/Button';

import ResetPasswordForm from
  '../features/auth/components/ResetPasswordForm';

import { useAuth } from
  '../features/auth/hooks/useAuth';

import { authService } from
  '../features/auth/services/auth.service';

import { getAuthErrorMessage } from
  '../features/auth/utils/auth.errors';

interface ResetPasswordPageProps {
  onLogin: () => void;
}

function ResetPasswordPage({
  onLogin,
}: ResetPasswordPageProps) {
  const {
    isLoading,
    isAuthenticated,
    isMember,
    isPasswordRecovery,
  } = useAuth();

  const [isLeaving, setIsLeaving] =
    useState(false);

  const [exitError, setExitError] =
    useState('');

  const leavingRef = useRef(false);

  async function handleReturnToLogin() {
    if (leavingRef.current) return;

    leavingRef.current = true;
    setIsLeaving(true);
    setExitError('');

    try {
      if (isPasswordRecovery) {
        const { error } =
          await authService.logout();

        if (error) {
          setExitError(
            getAuthErrorMessage(error)
          );

          return;
        }
      }
    } catch (error) {
      setExitError(
        getAuthErrorMessage(error)
      );

      return;
    } finally {
      leavingRef.current = false;
      setIsLeaving(false);
    }

    onLogin();
  }

  if (isLoading) {
    return (
      <main
        className="mx-auto flex w-full
        max-w-md flex-col items-center
        justify-center px-4 py-16
        text-center"
        role="status"
        aria-busy="true"
      >
        <LoaderCircle
          className="mb-5 size-12
          animate-spin text-primary
          motion-reduce:animate-none"
          aria-hidden="true"
        />

        <h1 className="text-xl font-bold">
          {isLeaving
            ? 'Giriş ekranına dönülüyor...'
            : 'Bağlantın kontrol ediliyor...'}
        </h1>

        <p className="mt-2 text-sm text-muted">
          Lütfen biraz bekle.
        </p>
      </main>
    );
  }

  const canResetPassword =
    isAuthenticated &&
    isMember &&
    isPasswordRecovery;

  if (!canResetPassword) {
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
            bg-soft-pink"
          >
            <Link2Off
              className="size-10 text-red-700"
              aria-hidden="true"
            />
          </div>

          <h1 className="text-2xl font-bold">
            Geçersiz Bağlantı
          </h1>

          <p className="mt-3 text-sm text-muted">
            Şifre sıfırlama bağlantın
            geçersiz olabilir veya
            süresi dolmuş olabilir.
          </p>

          <p className="mt-3 text-sm text-muted">
            Giriş ekranındaki Şifremi Unuttum
            seçeneğini kullanarak yeni bir
            bağlantı isteyebilirsin.
          </p>

          {exitError && (
            <div
              role="alert"
              className="mt-4 rounded-xl
              bg-soft-pink p-3 text-sm
              text-red-800"
            >
              {exitError}
            </div>
          )}

          <div className="mt-6">
            <Button
              variant="primary"
              fullWidth
              onClick={handleReturnToLogin}
            >
              Giriş Ekranına Dön
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className="mx-auto w-full
      max-w-md px-4 py-10"
    >
   <fieldset
  disabled={isLeaving}
  aria-busy={isLeaving}
  className="m-0 min-w-0 border-0 p-0"
>
  <ResetPasswordForm
    onSuccess={handleReturnToLogin}
  />
</fieldset>

{isLeaving && (
  <p
    role="status"
    className="mt-4 text-center text-sm text-muted"
  >
    Oturum kapatılıyor...
  </p>
)}

      {exitError && (
        <div
          role="alert"
          className="mt-4 space-y-3
          rounded-xl border-2
          border-red-500 bg-soft-pink
          p-3 text-sm text-red-800"
        >
          <p>{exitError}</p>

          <Button
            variant="outline"
            fullWidth
            onClick={handleReturnToLogin}
          >
            Oturumu Kapatmayı Tekrar Dene
          </Button>
        </div>
      )}
    </main>
  );
}

export default ResetPasswordPage;
