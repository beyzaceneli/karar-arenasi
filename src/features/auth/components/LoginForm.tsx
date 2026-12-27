import AuthCaptcha from './AuthCaptcha';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  Eye,
  EyeOff,
  LogIn,
  LoaderCircle,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { authService } from '../services/auth.service';

import {
  validateEmail,
  validateLoginPassword,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface LoginFormProps {
  onSuccess: () => void;
  onRegister: () => void;
  onGuestLogin: () => void;
  onForgotPassword: () => void;
}

interface LoginFormErrors {
  email?: string;
  password?: string;
}

function LoginForm({
  onSuccess,
  onRegister,
  onGuestLogin,
  onForgotPassword,
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [errors, setErrors] =
    useState<LoginFormErrors>({});

  const [formError, setFormError] =
    useState('');

  const submittingRef = useRef(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAttempt, setCaptchaAttempt] = useState(0);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setFormError('');

    const emailError = validateEmail(email);

    const passwordError =
      validateLoginPassword(password);

    setErrors({
      email: emailError ?? undefined,
      password: passwordError ?? undefined,
    });

    if (emailError || passwordError) {
      return;
    }

    if (!captchaToken) {
      setFormError('Lütfen güvenlik doğrulamasını tamamla.');
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);

    let loginSucceeded = false;

    try {
      const { data, error } =
        await authService.login({
          captchaToken,
          email: email.trim(),
          password,
        });

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      if (!data.session) {
        setFormError(
          'Oturum oluşturulamadı. Lütfen tekrar dene.'
        );

        return;
      }

      loginSucceeded = true;
    } catch (error) {
      setFormError(
        getAuthErrorMessage(error)
      );
    } finally {
      setCaptchaToken('');
      setCaptchaAttempt(n => n + 1);
      submittingRef.current = false;
      setIsSubmitting(false);
    }

    if (loginSucceeded) {
      onSuccess();
    }
  }

  return (
    <section className="mx-auto w-full max-w-md">
      <div className="mb-6 text-center">
        <div
          className="mx-auto mb-4 flex size-14
          items-center justify-center rounded-2xl
          border-2 border-ink bg-soft-purple"
        >
          <LogIn
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Tekrar Hoş Geldin!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Arenaya dön, kararını birlikte ver.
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
            label="E-posta"
            type="email"
            name="email"
            placeholder="ornek@email.com"
            autoComplete="email"
            inputMode="email"
            value={email}
            error={errors.email}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setEmail(event.target.value);

              setErrors((previous) => ({
                ...previous,
                email: undefined,
              }));

              setFormError('');
            }}
          />

          <div className="relative">
            <Input
              label="Şifre"
              type={
                showPassword
                  ? 'text'
                  : 'password'
              }
              name="password"
              placeholder="Şifreni gir"
              autoComplete="current-password"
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
                }));

                setFormError('');
              }}
            />

            <button
              type="button"
              disabled={isSubmitting}
              aria-label={
                showPassword
                  ? 'Şifreyi gizle'
                  : 'Şifreyi göster'
              }
              onClick={() =>
                setShowPassword(
                  (previous) => !previous
                )
              }
              className="mt-2 flex min-h-11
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
                ? 'Şifreyi gizle'
                : 'Şifreyi göster'}
            </button>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={onForgotPassword}
              disabled={isSubmitting}
              className="min-h-11 text-sm
              font-bold text-primary
              hover:underline
              disabled:opacity-50"
            >
              Şifremi unuttum
            </button>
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

          <AuthCaptcha key={captchaAttempt} onToken={setCaptchaToken} />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting || !captchaToken}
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

                Giriş yapılıyor...
              </span>
            ) : (
              'Giriş Yap'
            )}
          </Button>
        </form>

        <div
          className="my-5 flex items-center gap-3"
        >
          <div
            className="h-px flex-1 bg-ink/20"
            aria-hidden="true"
          />

          <span className="text-sm text-muted">
            veya
          </span>

          <div
            className="h-px flex-1 bg-ink/20"
            aria-hidden="true"
          />
        </div>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={isSubmitting}
          onClick={onGuestLogin}
        >
          Misafir Olarak Devam Et
        </Button>

        <p className="mt-4 text-center text-sm">
          Hesabın yok mu?{' '}

          <button
            type="button"
            onClick={onRegister}
            disabled={isSubmitting}
            className="min-h-11 font-bold
            text-primary hover:underline
            disabled:opacity-50"
          >
            Kayıt Ol
          </button>
        </p>
      </div>
    </section>
  );
}

export default LoginForm;
