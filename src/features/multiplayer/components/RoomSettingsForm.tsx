import { useId, useRef, useState } from 'react';

import type { FormEvent } from 'react';

import {
  CheckCircle2,
  Crown,
  Info,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Plus,
  PlusCircle,
  Timer,
  UsersRound,
} from 'lucide-react';

import Button from '../../../components/Button';
import Input from '../../../components/Input';

import {
  DEFAULT_ROOM_SETTINGS,
  DEFAULT_ROOM_NAME,
  MIN_PLAYERS,
  MAX_PLAYERS,
  MAX_ROOM_NAME_LENGTH,
  VOTING_DURATION_OPTIONS,
  OPTION_PERMISSION_OPTIONS,
} from '../constants';

import {
  normalizeRoomSettings,
  validateRoomSettings,
} from '../utils/room.validation';

import type {
  CreateRoomInput,
  RoomSettings,
  RoomSettingsErrors,
  RoomMutationResult,
  RoomServiceResult,
} from '../types/multiplayer.types';

interface RoomSettingsFormProps {
  onSubmit?: (settings: CreateRoomInput) =>
    | void
    | RoomServiceResult<RoomMutationResult>
    | Promise<void | RoomServiceResult<RoomMutationResult>>;
}

export default function RoomSettingsForm({
  onSubmit,
}: RoomSettingsFormProps) {
  const [settings, setSettings] = useState<RoomSettings>({
    ...DEFAULT_ROOM_SETTINGS,
  });

  const [errors, setErrors] = useState<RoomSettingsErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const capacityId = useId();
  const capacityErrorId = useId();
  const durationGroupId = useId();
  const permissionGroupId = useId();

  function updateSetting<K extends keyof RoomSettings>(
    key: K,
    value: RoomSettings[K],
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: undefined,
    }));

    setFormError(null);
  }

  function changeCapacity(amount: number) {
    const nextValue = Math.min(
      MAX_PLAYERS,
      Math.max(
        MIN_PLAYERS,
        settings.maxPlayers + amount,
      ),
    );

    updateSetting('maxPlayers', nextValue);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submittingRef.current || !onSubmit) {
      return;
    }

    setFormError(null);

    const validationErrors = validateRoomSettings(settings);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const normalizedSettings =
        normalizeRoomSettings(settings);

      const result = await onSubmit(normalizedSettings);

      if (result && !result.success) {
        setFormError(result.error.message);
      }
    } catch {
      setFormError(
        'Oda oluşturulamadı. Lütfen tekrar dene.',
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const capacityPercentage =
    ((settings.maxPlayers - MIN_PLAYERS) /
      (MAX_PLAYERS - MIN_PLAYERS)) *
    100;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="flex flex-col gap-6"
    >
      <fieldset
        disabled={isSubmitting}
        className="flex min-w-0 flex-col gap-6"
      >
        {/* Oda adı */}
        <section
          className="
            rounded-2xl border-2 border-[#20202A]
            bg-white p-5
            shadow-[3px_3px_0px_#20202A]
            sm:p-6
          "
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">
              Oda Bilgileri
            </h2>

            <span
              className="
                rounded-md bg-[#F0E7FF]
                px-2 py-1 text-xs font-bold
              "
            >
              İsteğe Bağlı
            </span>
          </div>

          <Input
            label="Oda Adı"
            name="roomName"
            type="text"
            placeholder="Örn. Akşam ne yiyelim?"
            value={settings.name}
            maxLength={MAX_ROOM_NAME_LENGTH}
            error={errors.name}
            fullWidth
            autoComplete="off"
            onChange={(event) =>
              updateSetting('name', event.target.value)
            }
          />

          <div
            className="
              mt-2 flex items-start
              justify-between gap-3
              text-xs text-[#66616E]
            "
          >
            <p>
              Boş bırakırsan oda adı Karar Arenası olur.
            </p>

            <span className="shrink-0">
              {settings.name.length}/{MAX_ROOM_NAME_LENGTH}
            </span>
          </div>
        </section>

        {/* Oyuncu kapasitesi */}
        <section
          className="
            rounded-2xl border-2 border-[#20202A]
            bg-white p-5
            shadow-[3px_3px_0px_#20202A]
            sm:p-6
          "
        >
          <div className="mb-5 flex items-center gap-3">
            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-lg border-2 border-[#20202A]
                bg-[#FFF1C9]
              "
            >
              <UsersRound size={22} aria-hidden="true" />
            </div>

            <label
              htmlFor={capacityId}
              className="flex-1 text-lg font-extrabold"
            >
              Maksimum Oyuncu
            </label>

            <output
              htmlFor={capacityId}
              className="
                rounded-lg border-2 border-[#20202A]
                bg-[#FFD166] px-3 py-2
                text-lg font-extrabold
              "
            >
              {settings.maxPlayers}
            </output>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Oyuncu kapasitesini azalt"
              disabled={settings.maxPlayers <= MIN_PLAYERS}
              onClick={() => changeCapacity(-1)}
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl border-2 border-[#20202A]
                bg-white
                shadow-[2px_2px_0px_#20202A]
                hover:bg-[#FFF1C9]
                disabled:cursor-not-allowed
                disabled:opacity-40
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#7C3AED]
              "
            >
              <Minus size={22} aria-hidden="true" />
            </button>

            <input
              id={capacityId}
              type="range"
              min={MIN_PLAYERS}
              max={MAX_PLAYERS}
              step={1}
              value={settings.maxPlayers}
              aria-invalid={Boolean(errors.maxPlayers)}
              aria-describedby={
                errors.maxPlayers
                  ? capacityErrorId
                  : undefined
              }
              onChange={(event) =>
                updateSetting(
                  'maxPlayers',
                  Number(event.target.value),
                )
              }
              style={{
                background: `linear-gradient(
                  to right,
                  #FFD166 0%,
                  #FFD166 ${capacityPercentage}%,
                  #E5E7EB ${capacityPercentage}%,
                  #E5E7EB 100%
                )`,
              }}
              className="
                h-3 min-w-0 flex-1 cursor-pointer
                appearance-none rounded-full
                border border-[#20202A]
                accent-[#7C3AED]
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-[#7C3AED]
              "
            />

            <button
              type="button"
              aria-label="Oyuncu kapasitesini artır"
              disabled={settings.maxPlayers >= MAX_PLAYERS}
              onClick={() => changeCapacity(1)}
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl border-2 border-[#20202A]
                bg-white
                shadow-[2px_2px_0px_#20202A]
                hover:bg-[#FFF1C9]
                disabled:cursor-not-allowed
                disabled:opacity-40
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#7C3AED]
              "
            >
              <Plus size={22} aria-hidden="true" />
            </button>
          </div>

          <div
            className="
              mt-3 flex justify-between
              text-xs font-bold text-[#66616E]
            "
          >
            <span>{MIN_PLAYERS} oyuncu</span>
            <span>{MAX_PLAYERS} oyuncu</span>
          </div>

          <p className="mt-4 text-sm text-[#66616E]">
            Oda sahibi dahil toplam oyuncu kapasitesi.
          </p>

          {errors.maxPlayers && (
            <p
              id={capacityErrorId}
              role="alert"
              className="mt-2 text-sm text-red-700"
            >
              {errors.maxPlayers}
            </p>
          )}
        </section>

        {/* Oylama süresi */}
        <fieldset
          className="
            min-w-0 rounded-2xl
            border-2 border-[#20202A]
            bg-white p-5
            shadow-[3px_3px_0px_#20202A]
            sm:p-6
          "
        >
          <legend className="sr-only">
            Oylama Süresi
          </legend>

          <div className="mb-4 flex items-center gap-3">
            <div
              className="
                flex h-10 w-10 items-center
                justify-center rounded-lg
                border-2 border-[#20202A]
                bg-[#F0E7FF]
              "
            >
              <Timer size={22} aria-hidden="true" />
            </div>

            <h2 className="text-lg font-extrabold">
              Oylama Süresi
            </h2>
          </div>

          <p className="mb-4 text-sm text-[#66616E]">
            Her karşılaşmada oyuncuların oy vermek için
            sahip olacağı süreyi belirle.
          </p>

          <div className="grid grid-cols-3 gap-3">
            {VOTING_DURATION_OPTIONS.map((option) => {
              const isSelected =
                settings.votingDuration === option.value;

              return (
                <label
                  key={option.label}
                  className="relative cursor-pointer"
                >
                  <input
                    type="radio"
                    name={durationGroupId}
                    value={option.value ?? 'unlimited'}
                    checked={isSelected}
                    onChange={() =>
                      updateSetting(
                        'votingDuration',
                        option.value,
                      )
                    }
                    className="peer sr-only"
                  />

                  <span
                    className={`
                      flex min-h-12 items-center
                      justify-center rounded-xl
                      border-2 border-[#20202A]
                      px-2 py-3 text-center
                      text-sm font-bold
                      transition-colors
                      peer-focus-visible:outline-2
                      peer-focus-visible:outline-offset-2
                      peer-focus-visible:outline-[#7C3AED]
                      ${
                        isSelected
                          ? 'bg-[#F0E7FF] shadow-[2px_2px_0px_#20202A]'
                          : 'bg-white hover:bg-[#FFF9F0]'
                      }
                    `}
                  >
                    {option.label}
                  </span>
                </label>
              );
            })}
          </div>

          {settings.votingDuration === null && (
            <div
              className="
                mt-4 flex items-start gap-2
                rounded-lg bg-[#FFF1C9] p-3
              "
            >
              <Info
                size={18}
                className="shrink-0"
                aria-hidden="true"
              />

              <p className="text-sm">
                Sınırsız süre seçildiğinde oylama,
                gerekli oylar tamamlanana kadar bekler.
              </p>
            </div>
          )}

          {errors.votingDuration && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {errors.votingDuration}
            </p>
          )}
        </fieldset>

        {/* Seçenek ekleme yetkisi */}
        <fieldset
          className="
            min-w-0 rounded-2xl
            border-2 border-[#20202A]
            bg-white p-5
            shadow-[3px_3px_0px_#20202A]
            sm:p-6
          "
        >
          <legend className="sr-only">
            Seçenek Ekleme Yetkisi
          </legend>

          <div className="mb-4 flex items-center gap-3">
            <div
              className="
                flex h-10 w-10 items-center
                justify-center rounded-lg
                border-2 border-[#20202A]
                bg-[#FFE3EC]
              "
            >
              <Crown size={22} aria-hidden="true" />
            </div>

            <h2 className="text-lg font-extrabold">
              Kim Seçenek Ekleyebilir?
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {OPTION_PERMISSION_OPTIONS.map((option) => {
              const isSelected =
                settings.optionPermission === option.value;

              const Icon =
                option.value === 'host'
                  ? Crown
                  : UsersRound;

              return (
                <label
                  key={option.value}
                  className="relative cursor-pointer"
                >
                  <input
                    type="radio"
                    name={permissionGroupId}
                    value={option.value}
                    checked={isSelected}
                    onChange={() =>
                      updateSetting(
                        'optionPermission',
                        option.value,
                      )
                    }
                    className="peer sr-only"
                  />

                  <span
                    className={`
                      flex items-center gap-3
                      rounded-xl border-2
                      border-[#20202A] p-4
                      transition-colors
                      peer-focus-visible:outline-2
                      peer-focus-visible:outline-offset-2
                      peer-focus-visible:outline-[#7C3AED]
                      ${
                        isSelected
                          ? 'bg-[#DDF8EA] shadow-[2px_2px_0px_#20202A]'
                          : 'bg-white hover:bg-[#FFF9F0]'
                      }
                    `}
                  >
                    <Icon
                      size={24}
                      className="shrink-0"
                      aria-hidden="true"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold">
                        {option.label}
                      </span>

                      <span
                        className="
                          mt-1 block text-sm
                          leading-relaxed text-[#66616E]
                        "
                      >
                        {option.description}
                      </span>
                    </span>

                    {isSelected && (
                      <CheckCircle2
                        size={22}
                        className="shrink-0 text-[#166534]"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </label>
              );
            })}
          </div>

          {errors.optionPermission && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {errors.optionPermission}
            </p>
          )}
        </fieldset>
      </fieldset>

      {/* Özel oda bilgisi */}
      <section
        className="
          flex items-start gap-3 rounded-2xl
          border-2 border-[#20202A]
          bg-[#F0E7FF] p-5
        "
      >
        <LockKeyhole
          size={25}
          className="shrink-0 text-[#7C3AED]"
          aria-hidden="true"
        />

        <div>
          <h2 className="font-extrabold">
            Özel Oda
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-[#66616E]">
            Odan yalnızca davet kodu veya katılım
            bağlantısına sahip oyunculara açık olacak.
          </p>
        </div>
      </section>

      {/* Oda özeti */}
      <section
        className="
          rounded-2xl border-2 border-[#20202A]
          bg-white p-5
          shadow-[3px_3px_0px_#20202A]
          sm:p-6
        "
      >
        <h2 className="mb-4 text-lg font-extrabold">
          Oda Özeti
        </h2>

        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="shrink-0 text-[#66616E]">
              Oda Adı
            </dt>

            <dd className="min-w-0 break-words text-right font-bold">
              {settings.name.trim() || DEFAULT_ROOM_NAME}
            </dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-[#66616E]">
              Oyuncu Kapasitesi
            </dt>

            <dd className="text-right font-bold">
              {settings.maxPlayers} oyuncu
            </dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-[#66616E]">
              Oylama Süresi
            </dt>

            <dd className="text-right font-bold">
              {settings.votingDuration === null
                ? 'Sınırsız'
                : `${settings.votingDuration} saniye`}
            </dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-[#66616E]">
              Seçenek Ekleme
            </dt>

            <dd className="text-right font-bold">
              {settings.optionPermission === 'host'
                ? 'Oda Sahibi'
                : 'Tüm Oyuncular'}
            </dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-[#66616E]">
              Oda Türü
            </dt>

            <dd className="font-bold">
              Özel
            </dd>
          </div>
        </dl>
      </section>

      {formError && (
        <p
          role="alert"
          className="
            rounded-xl border border-red-300
            bg-red-50 p-4 text-sm text-red-700
          "
        >
          {formError}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={isSubmitting || !onSubmit}
      >
        <span className="flex items-center justify-center gap-2">
          {isSubmitting ? (
            <LoaderCircle
              size={22}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : (
            <PlusCircle size={22} aria-hidden="true" />
          )}

          {isSubmitting
            ? 'Oda Oluşturuluyor...'
            : 'Odayı Oluştur'}
        </span>
      </Button>

      {!onSubmit && (
        <p className="text-center text-sm text-[#66616E]">
          Oda oluşturma şu anda kullanılamıyor.
        </p>
      )}
    </form>
  );
}
