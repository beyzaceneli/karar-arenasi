import AuthCaptcha from './AuthCaptcha';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  UserRound,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Info,
  LoaderCircle,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { authService } from '../services/auth.service';

import {
  validateUsername,
  MIN_USERNAME_LENGTH,
  MAX_USERNAME_LENGTH,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface GuestLoginFormProps {
  onSuccess: () => void;
  onLogin: () => void;
}

function GuestLoginForm({
  onSuccess,
  onLogin,
}: GuestLoginFormProps) {
  const [username, setUsername] = useState('');

  const [usernameError, setUsernameError] =
    useState('');

  const [formError, setFormError] =
    useState('');

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const submittingRef = useRef(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAttempt, setCaptchaAttempt] = useState(0);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setFormError('');

    const validationError =
      validateUsername(username);

    setUsernameError(
      validationError ?? ''
    );

    if (validationError) return;

    if (!captchaToken) {
      setFormError('Lütfen güvenlik doğrulamasını tamamla.');
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);

    let loginSucceeded = false;

    try {
      const { data, error } =
        await authService.loginAsGuest({
          captchaToken,
          username: username.trim(),
        });

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      if (
        !data.session ||
        data.user?.is_anonymous !== true
      ) {
        setFormError(
          'Misafir oturumu oluşturulamadı. Lütfen tekrar dene.'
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
          className="mx-auto mb-4 flex
          size-14 items-center
          justify-center rounded-2xl
          border-2 border-ink
          bg-soft-yellow"
        >
          <UserRound
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Misafir Olarak Katıl!
        </h1>

        <p className="mt-2 text-sm text-muted">
          Üyelik oluşturmadan arenaya katıl.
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
            error={usernameError || undefined}
            maxLength={MAX_USERNAME_LENGTH}
            disabled={isSubmitting}
            required
            fullWidth
            onChange={(event) => {
              setUsername(event.target.value);
              setUsernameError('');
              setFormError('');
            }}
          />

          <div
            className="flex items-center
            justify-between text-xs text-muted"
          >
            <span>
              {MIN_USERNAME_LENGTH}–
              {MAX_USERNAME_LENGTH} karakter
            </span>

            <span>
              {username.length}/
              {MAX_USERNAME_LENGTH}
            </span>
          </div>

          <div
            className="space-y-3 rounded-xl
            bg-soft-mint p-4"
          >
            <h2 className="text-sm font-bold">
              Misafir olarak neler yapabilirsin?
            </h2>

            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <CheckCircle
                  size={18}
                  className="shrink-0 text-green-700"
                  aria-hidden="true"
                />

                <span>
                  Oda oluşturabilir ve
                  odalara katılabilirsin.
                </span>
              </li>

              <li className="flex items-start gap-2">
                <CheckCircle
                  size={18}
                  className="shrink-0 text-green-700"
                  aria-hidden="true"
                />

                <span>
                  Arkadaşlarınla birlikte
                  oy kullanabilirsin.
                </span>
              </li>

              <li className="flex items-start gap-2">
                <CheckCircle
                  size={18}
                  className="shrink-0 text-green-700"
                  aria-hidden="true"
                />

                <span>
                  Daha sonra kalıcı hesap
                  oluşturabilirsin.
                </span>
              </li>
            </ul>
          </div>

          <div
            className="flex items-start gap-3
            rounded-xl bg-soft-yellow
            p-3 text-sm"
          >
            <Info
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              Çıkış yaparsan veya tarayıcı
              verilerini silersen misafir
              hesabına tekrar erişemeyebilirsin.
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
            variant="secondary"
            fullWidth
            disabled={isSubmitting || !captchaToken}
          >
            <span
              className="flex items-center
              justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin
                    motion-reduce:animate-none"
                    aria-hidden="true"
                  />

                  Arenaya katılınıyor...
                </>
              ) : (
                <>
                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                  />

                  Arenaya Katıl
                </>
              )}
            </span>
          </Button>
        </form>

        <button
          type="button"
          onClick={onLogin}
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

          Giriş Ekranına Dön
        </button>
      </div>
    </section>
  );
}

export default GuestLoginForm;
