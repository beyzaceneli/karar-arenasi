
import { useState } from 'react';

import {
  LoaderCircle,
  ShieldAlert,
} from 'lucide-react';

import Button from '../components/Button';

import UpgradeGuestForm from
  '../features/auth/components/UpgradeGuestForm';

import CompleteGuestUpgradeForm from
  '../features/auth/components/CompleteGuestUpgradeForm';

import { useAuth } from
  '../features/auth/hooks/useAuth';

interface UpgradeAccountPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

function UpgradeAccountPage({
  onBack,
  onSuccess,
}: UpgradeAccountPageProps) {
  const {
    isLoading,
    isPasswordRecovery,
    isGuest,
    guestUpgradeStatus,
  } = useAuth();

  const [showPasswordForm, setShowPasswordForm] =
    useState(false);

  if (isLoading) {
    return (
      <main
        role="status"
        aria-busy="true"
        className="mx-auto flex w-full
        max-w-md flex-col items-center
        px-4 py-16 text-center"
      >
        <LoaderCircle
          className="mb-5 size-12
          animate-spin text-primary
          motion-reduce:animate-none"
          aria-hidden="true"
        />

        <h1 className="text-xl font-bold">
          Hesabın Kontrol Ediliyor...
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
            Şifre Kurtarma İşlemi Devam Ediyor
          </h1>

          <p className="my-4 text-sm text-muted">
            Hesap dönüşümünden önce
            şifre kurtarma işlemini tamamla.
          </p>

          <Button
            variant="primary"
            fullWidth
            onClick={onBack}
          >
            Geri Dön
          </Button>
        </div>
      </main>
    );
  }

  if (showPasswordForm) {
    return (
      <main
        className="mx-auto w-full
        max-w-md px-4 py-10"
      >
        <CompleteGuestUpgradeForm
          onSuccess={onSuccess}
        />
      </main>
    );
  }

  if (
    !isGuest &&
    guestUpgradeStatus === 'idle'
  ) {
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
            Aktif Hesap Dönüşümü Bulunamadı
          </h1>

          <p className="my-4 text-sm text-muted">
            Bu sayfayı misafir hesabının
            üyelik işlemini tamamlamak
            için kullanabilirsin.
          </p>

          <Button
            variant="primary"
            fullWidth
            onClick={onBack}
          >
            Arenaya Dön
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="mx-auto w-full
      max-w-md px-4 py-10"
    >
      <UpgradeGuestForm
        onBack={onBack}
        onContinue={() =>
          setShowPasswordForm(true)
        }
      />
    </main>
  );
}

export default UpgradeAccountPage;
