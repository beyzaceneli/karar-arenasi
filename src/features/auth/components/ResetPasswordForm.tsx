
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle,
  LoaderCircle,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { authService } from '../services/auth.service';

import {
  validatePassword,
  validateConfirmPassword,
  MIN_PASSWORD_LENGTH,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface ResetPasswordFormProps {
  onSuccess: () => void;
}

interface ResetPasswordFormErrors {
  password?: string;
  confirmPassword?: string;
}

function ResetPasswordForm({
  onSuccess,
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [isReset, setIsReset] =
    useState(false);

  const [errors, setErrors] =
    useState<ResetPasswordFormErrors>({});

  const [formError, setFormError] =
    useState('');

  const submittingRef = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setFormError('');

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

    if (passwordError || confirmPasswordError) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const { data, error } =
        await authService.resetPassword({
          password,
        });

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      if (!data.user) {
        setFormError(
          'Şifre güncellenemedi. Lütfen tekrar dene.'
        );

        return;
      }

      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setIsReset(true);
    } catch (error) {
      setFormError(
        getAuthErrorMessage(error)
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (isReset) {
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
            Şifren Güncellendi!
          </h1>

          <div
            role="status"
            className="mt-3 space-y-3
            text-sm text-muted"
          >
            <p>
              Yeni şifren başarıyla kaydedildi.
            </p>

            <p>
              Yeni şifrenle hesabına
              tekrar giriş yapabilirsin.
            </p>
          </div>

          <div
            className="my-5 rounded-xl
            bg-soft-mint p-3 text-sm"
          >
            Arenada görüşmek üzere!
          </div>

          <Button
            variant="primary"
            fullWidth
            onClick={onSuccess}
          >
            Giriş Ekranına Dön
          </Button>
        </div>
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
          bg-soft-purple"
        >
          <LockKeyhole
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Yeni Şifreni Belirle!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Yeni şifrenle arenaya geri dön.
        </p>
      </div>

      <div
        className="rounded-2xl border-2
        border-ink bg-surface p-5
        shadow-[4px_4px_0_0_#20202a]
        sm:p-6"
      >
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          className="space-y-4"
        >
          <Input
            label="Yeni şifre"
            name="password"
            type={
              showPassword
                ? 'text'
                : 'password'
            }
            placeholder="Yeni şifreni gir"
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
            label="Yeni şifre tekrarı"
            name="confirmPassword"
            type={
              showPassword
                ? 'text'
                : 'password'
            }
            placeholder="Yeni şifreni tekrar gir"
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
            rounded-xl bg-soft-mint p-3
            text-sm"
          >
            <ShieldCheck
              size={20}
              className="shrink-0 text-green-700"
              aria-hidden="true"
            />

            <p>
              Hesabının güvenliği için güçlü
              ve tahmin edilmesi zor bir
              şifre oluştur.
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

                Şifre güncelleniyor...
              </span>
            ) : (
              'Şifremi Güncelle'
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}

export default ResetPasswordForm;
