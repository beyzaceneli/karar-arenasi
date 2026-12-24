
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  KeyRound,
  MailCheck,
  Eye,
  EyeOff,
  ShieldCheck,
  LoaderCircle,
  CheckCircle,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/auth.service';

import {
  validatePassword,
  validateConfirmPassword,
  MIN_PASSWORD_LENGTH,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface CompleteGuestUpgradeFormProps {
  onSuccess: () => void;
}

interface UpgradeFormErrors {
  password?: string;
  confirmPassword?: string;
}

function CompleteGuestUpgradeForm({
  onSuccess,
}: CompleteGuestUpgradeFormProps) {
  const {
    user,
    guestUpgrade,
    guestUpgradeStatus,
    isPasswordRecovery,
    finishGuestUpgrade,
  } = useAuth();

  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [isPasswordSaved, setIsPasswordSaved] =
    useState(false);

  const [isCompleted, setIsCompleted] =
    useState(false);

  const [errors, setErrors] =
    useState<UpgradeFormErrors>({});

  const [formError, setFormError] =
    useState('');

  const submittingRef = useRef(false);

  function completeLocalUpgrade() {
    const finished = finishGuestUpgrade();

    if (!finished) {
      setFormError(
        'Şifren kaydedildi ancak dönüşüm kaydı temizlenemedi. İşlemi tekrar tamamlamayı dene.'
      );

      return;
    }

    setFormError('');
    setIsCompleted(true);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      isPasswordSaved
    ) {
      return;
    }

    setFormError('');

    if (
      !guestUpgrade ||
      !user ||
      user.id !== guestUpgrade.userId ||
      guestUpgradeStatus !== 'awaiting_password' ||
      isPasswordRecovery
    ) {
      setFormError(
        'Hesap dönüşümü için uygun oturum bulunamadı.'
      );

      return;
    }

    const passwordError =
      validatePassword(password);

    const confirmPasswordError =
      validateConfirmPassword(
        password,
        confirmPassword
      );

    setErrors({
      password: passwordError ?? undefined,
      confirmPassword:
        confirmPasswordError ?? undefined,
    });

    if (
      passwordError ||
      confirmPasswordError
    ) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const { data, error } =
        await authService.completeGuestUpgrade({
          password,
          expectedUserId: guestUpgrade.userId,
          expectedEmail: guestUpgrade.email,
        });

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      const updatedUser = data?.user;

      if (
        !updatedUser ||
        updatedUser.id !== guestUpgrade.userId ||
        updatedUser.is_anonymous !== false ||
        !updatedUser.email_confirmed_at ||
        updatedUser.email?.trim().toLowerCase() !==
          guestUpgrade.email.trim().toLowerCase()
      ) {
        setFormError(
          'Hesap dönüşümü doğrulanamadı. Oturum bilgilerini kontrol et.'
        );

        return;
      }

      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setIsPasswordSaved(true);

      completeLocalUpgrade();
    } catch (error) {
      setFormError(
        getAuthErrorMessage(error)
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (isCompleted) {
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
            <CheckCircle
              className="size-10 text-green-700"
              aria-hidden="true"
            />
          </div>

          <h1 className="text-2xl font-bold">
            Artık Arenanın Üyesisin!
          </h1>

          <div
            role="status"
            className="my-4 space-y-3
            text-sm text-muted"
          >
            <p>
              Kalıcı üyeliğin başarıyla
              oluşturuldu.
            </p>

            <p>
              Mevcut kullanıcı kimliğin
              korundu.
            </p>

            <p>
              Artık e-posta adresin ve
              şifrenle giriş yapabilirsin.
            </p>
          </div>

          <Button
            variant="primary"
            fullWidth
            onClick={onSuccess}
          >
            Arenaya Devam Et
          </Button>
        </div>
      </section>
    );
  }

  if (isPasswordSaved) {
    return (
      <section
        className="mx-auto w-full max-w-md
        rounded-2xl border-2 border-ink
        bg-surface p-6 text-center"
      >
        <h1 className="text-xl font-bold">
          Şifren Kaydedildi
        </h1>

        <p className="my-4 text-sm text-muted">
          Üyelik işleminin son adımını
          tamamlaman gerekiyor.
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
          variant="primary"
          fullWidth
          disabled={
            isSubmitting ||
            isPasswordRecovery ||
            guestUpgradeStatus !== 'awaiting_password'
          }
          onClick={completeLocalUpgrade}
        >
          Dönüşümü Tamamla
        </Button>
      </section>
    );
  }

  if (
    !guestUpgrade ||
    !user ||
    user.id !== guestUpgrade.userId ||
    guestUpgradeStatus !== 'awaiting_password' ||
    isPasswordRecovery
  ) {
    return (
      <section
        className="mx-auto w-full max-w-md
        rounded-2xl border-2 border-ink
        bg-surface p-6 text-center"
      >
        <h1 className="text-xl font-bold">
          İşlem Tamamlanamıyor
        </h1>

        <p className="mt-3 text-sm text-muted">
          E-posta doğrulama durumunu
          ve mevcut oturumunu kontrol et.
        </p>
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
          <KeyRound
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Son Bir Adım!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Şifreni oluştur ve kalıcı
          üyeliğini tamamla.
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
          gap-3 rounded-xl bg-soft-mint p-3"
        >
          <MailCheck
            className="size-7 shrink-0 text-green-700"
            aria-hidden="true"
          />

          <div className="min-w-0">
            <p className="text-sm font-bold text-green-800">
              E-posta doğrulandı
            </p>

            <p className="break-all text-xs text-muted">
              {guestUpgrade.email}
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
            label="Şifre"
            name="password"
            type={
              showPassword
                ? 'text'
                : 'password'
            }
            placeholder="Şifreni oluştur"
            autoComplete="new-password"
            value={password}
            error={errors.password}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setPassword(event.target.value);

              setErrors((previous) => ({
                ...previous,
                password: undefined,
                confirmPassword: undefined,
              }));

              setFormError('');
            }}
          />

          <p className="text-xs text-muted">
            En az {MIN_PASSWORD_LENGTH} karakter
          </p>

          <Input
            label="Şifre tekrarı"
            name="confirmPassword"
            type={
              showPassword
                ? 'text'
                : 'password'
            }
            placeholder="Şifreni tekrar gir"
            autoComplete="new-password"
            value={confirmPassword}
            error={errors.confirmPassword}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setConfirmPassword(
                event.target.value
              );

              setErrors((previous) => ({
                ...previous,
                confirmPassword: undefined,
              }));

              setFormError('');
            }}
          />

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              setShowPassword(
                (previous) => !previous
              )
            }
            className="flex min-h-11
            items-center gap-2 text-sm
            font-semibold text-muted
            hover:text-primary
            disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff
                size={18}
                aria-hidden="true"
              />
            ) : (
              <Eye
                size={18}
                aria-hidden="true"
              />
            )}

            {showPassword
              ? 'Şifreleri gizle'
              : 'Şifreleri göster'}
          </button>

          <div
            className="flex items-start gap-3
            rounded-xl bg-soft-yellow
            p-3 text-sm"
          >
            <ShieldCheck
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              Mevcut kullanıcı kimliğin
              korunacak. Yeni bir hesap
              oluşturulmayacak.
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
            {isSubmitting ? (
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

                Üyelik tamamlanıyor...
              </span>
            ) : (
              'Üyeliğimi Tamamla'
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}

export default CompleteGuestUpgradeForm;
