
import { useRef, useState } from 'react';

import type { FormEvent } from 'react';

import {
  ArrowRight,
  Info,
  LoaderCircle,
  LogIn,
  LockKeyhole,
} from 'lucide-react';

import Button from '../../../components/Button';

import RoomCodeInput from './RoomCodeInput';

import type {
  RoomMutationResult,
  RoomServiceResult,
} from '../types/multiplayer.types';

import {
  normalizeRoomCode,
  validateRoomCode,
} from '../utils/room.validation';

// =====================================================
// FORM PROPS
// =====================================================

interface JoinRoomFormProps {
  initialRoomCode?: string;

  onSubmit?: (
    roomCode: string,
  ) =>
    | void
    | RoomServiceResult<RoomMutationResult>
    | Promise<void | RoomServiceResult<RoomMutationResult>>;
}

// =====================================================
// JOIN ROOM FORM
// =====================================================

export default function JoinRoomForm({
  initialRoomCode = '',
  onSubmit,
}: JoinRoomFormProps) {
  const [roomCode, setRoomCode] = useState(() => {
    const normalizedCode =
      normalizeRoomCode(initialRoomCode);

    return validateRoomCode(normalizedCode)
      ? ''
      : normalizedCode;
  });

  const [roomCodeError, setRoomCodeError] =
    useState<string | null>(null);

  const [formError, setFormError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const submittingRef = useRef(false);

  // ===================================================
  // ROOM CODE CHANGE
  // ===================================================

  function handleRoomCodeChange(value: string) {
    setRoomCode(value);
    setRoomCodeError(null);
    setFormError(null);
  }

  // ===================================================
  // FORM SUBMIT
  // ===================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submittingRef.current || !onSubmit) {
      return;
    }

    setRoomCodeError(null);
    setFormError(null);

    const normalizedCode =
      normalizeRoomCode(roomCode);

    const validationError =
      validateRoomCode(normalizedCode);

    if (validationError) {
      setRoomCodeError(validationError);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await onSubmit(normalizedCode);

      if (result && !result.success) {
        setFormError(result.error.message);
      }
    } catch {
      setFormError(
        'Odaya katılınamadı. Lütfen tekrar dene.',
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // ===================================================
  // FORM
  // ===================================================

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="
          flex flex-col gap-6
          rounded-2xl border-2
          border-[#20202A]
          bg-white p-5
          shadow-[4px_4px_0px_#20202A]
          sm:p-6
        "
      >
        <div>
          <h2 className="text-xl font-extrabold">
            Davet Kodunu Gir
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#66616E]">
            Arkadaşının seninle paylaştığı davet
            kodunu aşağıdaki alana yaz veya yapıştır.
          </p>
        </div>

        <RoomCodeInput
          value={roomCode}
          onChange={handleRoomCodeChange}
          error={roomCodeError ?? undefined}
          disabled={isSubmitting}
        />

        {formError && (
          <p
            role="alert"
            className="
              rounded-xl border border-red-300
              bg-red-50 p-3
              text-sm font-medium text-red-700
            "
          >
            {formError}
          </p>
        )}

        <Button
          type="submit"
          variant="secondary"
          size="lg"
          fullWidth
          disabled={isSubmitting || !onSubmit}
        >
          <span className="flex items-center justify-center gap-2">
            {isSubmitting ? (
              <LoaderCircle
                size={22}
                className="
                  animate-spin
                  motion-reduce:animate-none
                "
                aria-hidden="true"
              />
            ) : (
              <LogIn size={22} aria-hidden="true" />
            )}

            {isSubmitting
              ? 'Odaya Katılınıyor...'
              : 'Odaya Katıl'}
          </span>
        </Button>

        {!onSubmit && (
          <p className="text-center text-sm text-[#66616E]">
            Odaya katılma şu anda kullanılamıyor.
          </p>
        )}
      </form>

      {/* Özel oda bilgisi */}
      <section
        className="
          flex items-start gap-3
          rounded-2xl border-2
          border-[#20202A]
          bg-[#FFF1C9] p-5
        "
      >
        <LockKeyhole
          size={25}
          className="shrink-0"
          aria-hidden="true"
        />

        <div>
          <h2 className="font-extrabold">
            Özel Arena
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-[#66616E]">
            Sadece davet koduna veya katılım
            bağlantısına sahip olduğun odalara
            katılabilirsin.
          </p>
        </div>
      </section>

      {/* Nasıl çalışır? */}
      <section
        className="
          rounded-2xl border-2
          border-[#20202A]
          bg-[#F0E7FF] p-5
        "
      >
        <div className="mb-4 flex items-center gap-2">
          <Info
            size={22}
            className="text-[#7C3AED]"
            aria-hidden="true"
          />

          <h2 className="font-extrabold">
            Nasıl Çalışır?
          </h2>
        </div>

        <ol className="flex flex-col gap-4">
          {[
            'Arkadaşından 6 karakterli davet kodunu al.',
            'Davet kodunu gir ve odaya katıl.',
            'Bekleme odasında hazır ol ve turnuvaya başla.',
          ].map((step, index) => (
            <li
              key={step}
              className="flex items-center gap-3"
            >
              <span
                className="
                  flex h-8 w-8 shrink-0
                  items-center justify-center
                  rounded-lg border-2
                  border-[#20202A]
                  bg-white text-sm font-extrabold
                "
              >
                {index + 1}
              </span>

              <span className="flex-1 text-sm leading-relaxed">
                {step}
              </span>

              <ArrowRight
                size={16}
                className="shrink-0 text-[#7C3AED]"
                aria-hidden="true"
              />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
