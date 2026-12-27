import AuthCaptcha from './AuthCaptcha';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  UserRoundPlus,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
  MailCheck,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { authService } from '../services/auth.service';

import {
  validateUsername,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  MAX_USERNAME_LENGTH,
  MIN_PASSWORD_LENGTH,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface RegisterFormProps {
  onLogin: () => void;
}

interface RegisterFormErrors {
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function RegisterForm({
  onLogin,
}: RegisterFormProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [isRegistered, setIsRegistered] =
    useState(false);

  const [errors, setErrors] =
    useState<RegisterFormErrors>({});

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

    const usernameError =
      validateUsername(username);

    const emailError =
      validateEmail(email);

    const passwordError =
      validatePassword(password);

    const confirmPasswordError =
      validateConfirmPassword(
        password,
        confirmPassword
      );

    setErrors({
      username: usernameError ?? undefined,
      email: emailError ?? undefined,
      password: passwordError ?? undefined,
      confirmPassword:
        confirmPasswordError ?? undefined,
    });

    if (
      usernameError ||
      emailError ||
      passwordError ||
      confirmPasswordError
    ) {
      return;
    }

    if (!captchaToken) {
      setFormError('Lütfen güvenlik doğrulamasını tamamla.');
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const { data, error } =
        await authService.register({
          captchaToken,
          username: username.trim(),
          email: email.trim(),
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
          'Kayıt işlemi tamamlanamadı. Lütfen tekrar dene.'
        );

        return;
      }

      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setIsRegistered(true);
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
  }

  if (isRegistered) {
    return (
      <section
        className="mx-auto w-full max-w-md"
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
            <MailCheck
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
            <p>
              Kayıt talebin alındı.
            </p>

            <p
              className="break-all
              font-bold text-primary"
            >
              {email.trim()}
            </p>

            <p>
              Yeni hesabını doğrulamak için
              gelen kutundaki doğrulama
              bağlantısını kontrol et.
            </p>
          </div>

          <div
            className="my-5 rounded-xl
            border-2 border-ink
            bg-soft-yellow p-3 text-sm"
          >
            E-postayı göremiyorsan spam
            veya gereksiz posta klasörünü
            kontrol et.
          </div>

          <Button
            variant="primary"
            fullWidth
            onClick={onLogin}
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
          border-2 border-ink bg-soft-mint"
        >
          <UserRoundPlus
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Arenaya Katıl!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Hesabını oluştur, arkadaşlarınla
          karar ver.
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
            label="Kullanıcı adı"
            name="username"
            type="text"
            placeholder="Kullanıcı adını gir"
            autoComplete="nickname"
            value={username}
            error={errors.username}
            maxLength={MAX_USERNAME_LENGTH}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setUsername(event.target.value);

              setErrors((previous) => ({
                ...previous,
                username: undefined,
              }));

              setFormError('');
            }}
          />

          <p className="text-xs text-muted">
            3–20 karakter
          </p>

          <Input
            label="E-posta"
            name="email"
            type="email"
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
            rounded-xl bg-soft-purple p-3
            text-sm"
          >
            <Mail
              size={20}
              className="shrink-0 text-primary"
              aria-hidden="true"
            />

            <p>
              Hesabını kullanabilmek için
              e-posta adresini doğrulaman
              gerekecek.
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

                Hesap oluşturuluyor...
              </span>
            ) : (
              'Hesap Oluştur'
            )}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm">
          Zaten hesabın var mı?{' '}

          <button
            type="button"
            onClick={onLogin}
            disabled={isSubmitting}
            className="min-h-11 font-bold
            text-primary hover:underline
            disabled:opacity-50"
          >
            Giriş Yap
          </button>
        </p>
      </div>
    </section>
  );
}

export default RegisterForm;
