
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  UserRoundCheck,
  UserRound,
  CheckCircle,
  Mail,
  MailCheck,
  LoaderCircle,
  ArrowLeft,
  Info,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/auth.service';

import {
  validateEmail,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
  isDefinitiveUpgradeError,
} from '../utils/auth.errors';
import {
  loadGuestUpgrade,
} from '../utils/auth.storage';

interface UpgradeGuestFormProps {
  onBack: () => void;
  onContinue: () => void;
}

function UpgradeGuestForm({
  onBack,
  onContinue,
}: UpgradeGuestFormProps) {
  const {
     user,
  isLoading,
  isGuest,
  isPasswordRecovery,
  username,
  guestUpgrade,
  guestUpgradeStatus,
  beginGuestUpgrade,
  cancelGuestUpgrade,
  } = useAuth();

  const [email, setEmail] = useState('');

  const [emailError, setEmailError] =
    useState('');

  const [formError, setFormError] =
    useState('');

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const submittingRef = useRef(false);

  const [isRefreshing, setIsRefreshing] =
  useState(false);

const refreshingRef = useRef(false);


async function handleSubmit(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (submittingRef.current) return;

  setFormError('');

  if (
    !user ||
    !isGuest ||
    isPasswordRecovery ||
    guestUpgrade !== null
  ) {
    setFormError(
      'Şu anda hesap dönüşümü başlatılamıyor.'
    );

    return;
  }

  const validationError =
    validateEmail(email);

  setEmailError(validationError ?? '');

  if (validationError) return;

  const normalizedEmail = email.trim();

  submittingRef.current = true;
  setIsSubmitting(true);

  try {
    const started =
      beginGuestUpgrade(normalizedEmail);

    if (!started) {
      setFormError(
        'Dönüşüm işlemi başlatılamadı. Lütfen tekrar dene.'
      );

      return;
    }

    const startedUpgrade =
      loadGuestUpgrade();

    if (
      !startedUpgrade ||
      startedUpgrade.userId !== user.id ||
      startedUpgrade.email !== normalizedEmail
    ) {
      setFormError(
        'Dönüşüm kaydı doğrulanamadı.'
      );

      return;
    }

    const { error } =
      await authService.upgradeGuestEmail({
        email: normalizedEmail,
      });

    if (error) {
      const errorMessage =
        getAuthErrorMessage(error);

      if (isDefinitiveUpgradeError(error)) {
        const cleared =
          cancelGuestUpgrade(startedUpgrade);

        if (cleared) {
          setFormError(errorMessage);
        } else {
          setFormError(
            `${errorMessage} Dönüşüm kaydı temizlenemedi.`
          );
        }

        return;
      }

      setFormError(
        `${errorMessage} Dönüşüm durumunu kontrol etmeden yeni bir talep oluşturma.`
      );

      return;
    }
  } catch (error) {
    setFormError(
      `${getAuthErrorMessage(error)} İşlemin tamamlanıp tamamlanmadığını kontrol et.`
    );
  } finally {
    submittingRef.current = false;
    setIsSubmitting(false);
  }
}


  async function handleCheckVerification() {
  if (
    refreshingRef.current ||
    submittingRef.current
  ) {
    return;
  }

  refreshingRef.current = true;
  setIsRefreshing(true);
  setFormError('');

  try {
    const { data, error } =
      await authService.refreshSession();

    if (error) {
      setFormError(
        getAuthErrorMessage(error)
      );

      return;
    }

    const user = data.session?.user;

    if (
      !user ||
      !guestUpgrade ||
      user.id !== guestUpgrade.userId
    ) {
      setFormError(
        'Mevcut oturum dönüşüm kaydıyla eşleşmiyor.'
      );

      return;
    }

    const isExpectedEmail =
      user.email?.trim().toLowerCase() ===
      guestUpgrade.email.trim().toLowerCase();

    if (
      !isExpectedEmail ||
      !user.email_confirmed_at
    ) {
      setFormError(
        'E-posta doğrulaması henüz tamamlanmadı.'
      );
    }
  } catch (error) {
    setFormError(
      getAuthErrorMessage(error)
    );
  } finally {
    refreshingRef.current = false;
    setIsRefreshing(false);
  }
}

  function handleClearTracking() {
    const cleared = cancelGuestUpgrade();

    if (!cleared) {
      setFormError(
        'Dönüşüm kaydı temizlenemedi.'
      );

      return;
    }

    setFormError('');
  }
  

  if (isLoading || isSubmitting) {
    return (
      <section
        role="status"
        aria-busy="true"
        className="mx-auto flex w-full
        max-w-md flex-col items-center
        py-12 text-center"
      >
        <LoaderCircle
          className="mb-4 size-12
          animate-spin text-primary
          motion-reduce:animate-none"
          aria-hidden="true"
        />

        <h1 className="text-xl font-bold">
          {isSubmitting
            ? 'Talebin işleniyor...'
            : 'Hesabın kontrol ediliyor...'}
        </h1>

        <p className="mt-2 text-sm text-muted">
          Lütfen biraz bekle.
        </p>
      </section>
    );
  }

  if (
    guestUpgradeStatus === 'awaiting_password' &&
    !isPasswordRecovery
  ) {
    return (
      <section className="mx-auto w-full max-w-md">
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
            <MailCheck
              className="size-10 text-green-700"
              aria-hidden="true"
            />
          </div>

          <h1 className="text-2xl font-bold">
            E-postan Doğrulandı!
          </h1>

          <p className="my-4 text-sm text-muted">
            Kalıcı üyeliğini tamamlamak için
            yeni şifreni oluştur.
          </p>

          <Button
            variant="primary"
            fullWidth
            onClick={onContinue}
          >
            Şifremi Oluştur
          </Button>
        </div>
      </section>
    );
  }

  if (
    guestUpgrade &&
    guestUpgradeStatus ===
      'awaiting_email_confirmation' &&
    !isPasswordRecovery
  ) {
    return (
      <section className="mx-auto w-full max-w-md">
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
            bg-soft-purple"
          >
            <Mail
              className="size-10 text-primary"
              aria-hidden="true"
            />
          </div>

          <h1 className="text-2xl font-bold">
            E-postanı Kontrol Et!
          </h1>

          <div
            role="status"
            className="mt-3 space-y-3
            text-sm text-muted"
          >
            <p className="break-all font-bold text-primary">
              {guestUpgrade.email}
            </p>

            <p>
              E-posta doğrulama işlemin
              henüz tamamlanmadı.
            </p>

            <p>
              Doğrulama bağlantısı ulaştıysa
              aynı tarayıcıda açarak
              işlemini tamamla.
            </p>
          </div>

          <div
            className="my-5 flex items-start
            gap-3 rounded-xl bg-soft-yellow
            p-3 text-left text-sm"
          >
            <Info
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              İşlem tamamlanana kadar
              hesabından çıkış yapma
              ve tarayıcı verilerini silme.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-xl
              border-2 border-red-500
              bg-soft-pink p-3 text-sm
              text-red-800"
            >
              {formError}
            </div>
          )}

      <Button
  variant="primary"
  fullWidth
  disabled={isRefreshing}
  onClick={handleCheckVerification}
>
  {isRefreshing ? (
    <span
      className="flex items-center
      justify-center gap-2"
    >
      <LoaderCircle
        size={20}
        className="animate-spin
        motion-reduce:animate-none"
        aria-hidden="true"
      />

      Kontrol ediliyor...
    </span>
  ) : (
    'Doğrulama Durumunu Kontrol Et'
  )}
</Button>

          <button
            type="button"
            onClick={onBack}
            className="mt-3 min-h-11
            text-sm font-bold text-primary
            hover:underline"
            disabled={isRefreshing}
          >
            Arenaya Dön
          </button>
        </div>
      </section>
    );
  }

  if (guestUpgradeStatus === 'account_mismatch') {
    return (
      <section
        className="mx-auto w-full max-w-md
        rounded-2xl border-2 border-ink
        bg-surface p-6 text-center"
      >
        <h1 className="text-xl font-bold">
          Hesap Eşleşmiyor
        </h1>

        <p className="my-4 text-sm text-muted">
          Mevcut oturumun daha önce
          başlatılan hesap dönüşümüyle
          eşleşmiyor.
        </p>

        <p className="mb-4 text-sm text-muted">
          Yerel kaydı temizlemek,
          Supabase üzerindeki bekleyen
          e-posta işlemini iptal etmez.
        </p>

        {formError && (
          <p
            role="alert"
            className="mb-4 text-sm text-red-800"
          >
            {formError}
          </p>
        )}

        <Button
          variant="outline"
          fullWidth
          onClick={handleClearTracking}
        >
          Yerel Dönüşüm Kaydını Temizle
        </Button>

        <button
          type="button"
          onClick={onBack}
          className="mt-3 min-h-11
          text-sm font-bold text-primary
          hover:underline"
        >
          Geri Dön
        </button>
      </section>
    );
  }

  if (!isGuest || isPasswordRecovery) {
    return (
      <section
        className="mx-auto w-full max-w-md
        rounded-2xl border-2 border-ink
        bg-surface p-6 text-center"
      >
        <h1 className="text-xl font-bold">
          Hesap Dönüşümü Kullanılamıyor
        </h1>

        <p className="my-4 text-sm text-muted">
          Bu işlemi yalnızca uygun bir
          misafir oturumuyla yapabilirsin.
        </p>

        <Button
          variant="primary"
          fullWidth
          onClick={onBack}
        >
          Geri Dön
        </Button>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-md">
      <div className="mb-6 text-center">
        <div
          className="mx-auto mb-4 flex
          size-14 items-center
          justify-center rounded-2xl
          border-2 border-ink
          bg-soft-mint"
        >
          <UserRoundCheck
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Arenada Kalıcı Ol!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Misafir hesabını kalıcı
          üyeliğe dönüştür.
        </p>
      </div>

      <div
        className="rounded-2xl border-2
        border-ink bg-surface p-5
        shadow-[4px_4px_0_0_#20202a]
        sm:p-6"
      >
        <div
          className="mb-5 flex items-center
          gap-3 rounded-xl bg-soft-purple p-3"
        >
          <UserRound
            className="size-8 shrink-0 text-primary"
            aria-hidden="true"
          />

          <div className="min-w-0">
            <p className="break-words font-bold">
              {username ?? 'Misafir'}
            </p>

            <p className="text-xs text-muted">
              Misafir hesabı
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          className="space-y-4"
        >
          <Input
            label="E-posta"
            name="email"
            type="email"
            placeholder="ornek@email.com"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={emailError || undefined}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError('');
              setFormError('');
            }}
          />

          <div
            className="space-y-3 rounded-xl
            bg-soft-mint p-4"
          >
            <h2 className="text-sm font-bold">
              Kalıcı üyeliğin avantajları
            </h2>

            <ul className="space-y-2 text-sm">
              {[
                'Mevcut kullanıcı kimliğini koru.',
                'Hesabına farklı cihazlardan eriş.',
                'Turnuva geçmişini sakla.',
                'Şifreni unuttuğunda hesabını kurtar.',
              ].map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2"
                >
                  <CheckCircle
                    size={18}
                    className="shrink-0 text-green-700"
                    aria-hidden="true"
                  />

                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="flex items-start gap-3
            rounded-xl bg-soft-yellow
            p-3 text-sm"
          >
            <Mail
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              Önce e-posta adresini
              doğrulayacak, ardından
              şifreni oluşturacaksın.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border-2
              border-red-500 bg-soft-pink
              p-3 text-sm font-semibold
              text-red-800"
            >
              {formError}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting}
          >
            Hesabımı Yükselt
          </Button>
        </form>

        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="mx-auto mt-4 flex
          min-h-11 items-center
          justify-center gap-2
          text-sm font-bold text-primary
          hover:underline
          disabled:opacity-50"
        >
          <ArrowLeft
            size={18}
            aria-hidden="true"
          />

          Şimdilik Misafir Olarak Devam Et
        </button>
      </div>
    </section>
  );
}

export default UpgradeGuestForm;
