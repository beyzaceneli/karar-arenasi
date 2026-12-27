import AuthCaptcha from './AuthCaptcha';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  KeyRound,
  MailCheck,
  ArrowLeft,
  LoaderCircle,
  Info,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import { authService } from '../services/auth.service';

import {
  validateEmail,
} from '../utils/auth.validation';

import {
  getAuthErrorMessage,
} from '../utils/auth.errors';

interface ForgotPasswordFormProps {
  onLogin: () => void;
}

function ForgotPasswordForm({
  onLogin,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('');

  const [emailError, setEmailError] =
    useState('');

  const [formError, setFormError] =
    useState('');

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [isSubmitted, setIsSubmitted] =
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
      validateEmail(email);

    setEmailError(
      validationError ?? ''
    );

    if (validationError) return;

    if (!captchaToken) {
      setFormError('Lütfen güvenlik doğrulamasını tamamla.');
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const { error } =
        await authService.forgotPassword({
          captchaToken,
          email: email.trim(),
        });

      if (error) {
        setFormError(
          getAuthErrorMessage(error)
        );

        return;
      }

      setIsSubmitted(true);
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

  if (isSubmitted) {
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
              Şifre sıfırlama talebin alındı.
            </p>

            <p
              className="break-all
              font-bold text-primary"
            >
              {email.trim()}
            </p>

            <p>
              Bu adrese kayıtlı bir hesap
              varsa şifre sıfırlama
              bağlantısı gönderilecektir.
            </p>
          </div>

          <div
            className="my-5 flex
            items-start gap-3 rounded-xl
            bg-soft-yellow p-3 text-left
            text-sm"
          >
            <Info
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              E-postayı göremiyorsan spam
              veya gereksiz posta klasörünü
              kontrol et.
            </p>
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
          border-2 border-ink
          bg-soft-purple"
        >
          <KeyRound
            className="size-7 text-primary"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-2xl font-bold sm:text-3xl">
          Şifreni mi Unuttun?
        </h1>

        <p className="mt-2 text-sm text-muted">
          E-posta adresini gir,
          şifreni yenile.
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

          <p className="text-sm text-muted">
            Hesabına kayıtlı e-posta
            adresini gir.
          </p>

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

                Gönderiliyor...
              </span>
            ) : (
              'Sıfırlama Bağlantısı Gönder'
            )}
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

export default ForgotPasswordForm;
