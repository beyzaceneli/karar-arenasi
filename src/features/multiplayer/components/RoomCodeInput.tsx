
import { useId, useRef, useState } from 'react';

import {
  CheckCircle2,
  ClipboardPaste,
  Hash,
} from 'lucide-react';

import { ROOM_CODE_LENGTH } from '../constants';

import {
  normalizeRoomCode,
  validateRoomCode,
} from '../utils/room.validation';

interface RoomCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export default function RoomCodeInput({
  value,
  onChange,
  error,
  disabled = false,
}: RoomCodeInputProps) {
  const inputId = useId();
  const descriptionId = useId();
  const errorId = useId();

  const inputRef = useRef<HTMLInputElement>(null);

  const [clipboardError, setClipboardError] =
    useState<string | null>(null);

  const [isPasting, setIsPasting] = useState(false);

  const pastingRef = useRef(false);

  const isComplete =
    value.length === ROOM_CODE_LENGTH &&
    validateRoomCode(value) === null;

  function handleChange(nextValue: string) {
    setClipboardError(null);

    const formattedValue = normalizeRoomCode(
      nextValue,
    )
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, ROOM_CODE_LENGTH);

    onChange(formattedValue);
  }

  async function handlePaste() {
    if (disabled || pastingRef.current) return;

    setClipboardError(null);

    if (!navigator.clipboard?.readText) {
      setClipboardError(
        'Panoya erişilemiyor. Davet kodunu manuel olarak yapıştırabilirsin.',
      );

      inputRef.current?.focus();
      return;
    }

    pastingRef.current = true;
    setIsPasting(true);

    try {
      const clipboardText =
        await navigator.clipboard.readText();

      const normalizedCode =
        normalizeRoomCode(clipboardText);

      const validationError =
        validateRoomCode(normalizedCode);

      if (validationError) {
        setClipboardError(
          'Panoda geçerli bir davet kodu bulunamadı.',
        );

        return;
      }

      onChange(normalizedCode);
    } catch {
      setClipboardError(
        'Panoya erişilemedi. Kodu manuel olarak yapıştırabilirsin.',
      );
    } finally {
      pastingRef.current = false;
      setIsPasting(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="flex items-center gap-2 font-extrabold"
        >
          <Hash size={20} aria-hidden="true" />

          Davet Kodu
        </label>

        <span className="text-xs font-bold text-[#66616E]">
          {value.length}/{ROOM_CODE_LENGTH}
        </span>
      </div>

      <div className="flex items-stretch gap-2">
        <input
          ref={inputRef}
          id={inputId}
          name="roomCode"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={ROOM_CODE_LENGTH}
          placeholder="A7K2M9"
          value={value}
          disabled={disabled || isPasting}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${descriptionId} ${errorId}`
              : descriptionId
          }
          onChange={(event) =>
            handleChange(event.target.value)
          }
          onPaste={(event) => {
            event.preventDefault();

            setClipboardError(null);

            const pastedCode = normalizeRoomCode(
              event.clipboardData.getData('text'),
            );

            if (validateRoomCode(pastedCode)) {
              setClipboardError(
                'Yapıştırdığın değer geçerli bir davet kodu değil.',
              );

              return;
            }

            onChange(pastedCode);
          }}
          className={`
            min-h-16 min-w-0 flex-1
            rounded-xl border-2
            bg-[#FFF9F0] px-3 py-3
            text-center font-mono text-xl
            font-extrabold uppercase
            tracking-[0.2em]
            text-[#20202A]
            placeholder:text-[#A5A0AA]
            sm:text-2xl sm:tracking-[0.3em]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#7C3AED]
            disabled:cursor-not-allowed
            disabled:opacity-60
            ${
              error
                ? 'border-red-600'
                : 'border-[#20202A]'
            }
          `}
        />

        <button
          type="button"
          onClick={handlePaste}
          disabled={disabled || isPasting}
          aria-label="Davet kodunu panodan yapıştır"
          className="
            flex min-w-12 shrink-0
            items-center justify-center
            gap-2 rounded-xl
            border-2 border-[#20202A]
            bg-[#F0E7FF] px-3
            font-bold
            shadow-[2px_2px_0px_#20202A]
            transition-colors
            hover:bg-[#E9D5FF]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#7C3AED]
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >
          <ClipboardPaste size={22} aria-hidden="true" />

          <span className="hidden sm:inline">
            {isPasting ? 'Bekle...' : 'Yapıştır'}
          </span>
        </button>
      </div>

      {/* Davet kodunun görsel gösterimi */}
      <div
        aria-hidden="true"
        className="grid grid-cols-6 gap-1.5 sm:gap-2"
      >
        {Array.from(
          { length: ROOM_CODE_LENGTH },
          (_, index) => {
            const character = value[index];

            return (
              <div
                key={index}
                className={`
                  flex aspect-square min-w-0
                  items-center justify-center
                  rounded-lg border-2
                  border-[#20202A]
                  font-mono text-lg font-extrabold
                  sm:text-2xl
                  ${
                    character
                      ? 'bg-[#F0E7FF] text-[#20202A]'
                      : 'bg-[#FFF9F0] text-[#A5A0AA]'
                  }
                `}
              >
                {character || '–'}
              </div>
            );
          },
        )}
      </div>

      <div
        id={descriptionId}
        aria-live="polite"
        className="min-h-5"
      >
        {isComplete && !error ? (
          <p className="flex items-center gap-2 text-sm font-bold text-[#166534]">
            <CheckCircle2
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />

            Davet kodu formatı geçerli.
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-[#66616E]">
            Davet kodu {ROOM_CODE_LENGTH} harf ve/veya
            rakamdan oluşur.
          </p>
        )}
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-sm font-medium text-red-700"
        >
          {error}
        </p>
      )}

      {clipboardError && (
        <p
          role="alert"
          className="
            rounded-lg border border-[#20202A]
            bg-[#FFF1C9] p-3
            text-sm text-[#854D0E]
          "
        >
          {clipboardError}
        </p>
      )}
    </div>
  );
}
