
import {
  ArrowLeft,
  Settings,
  Swords,
} from 'lucide-react';

import RoomSettingsForm from '../features/multiplayer/components/RoomSettingsForm';

import { useCreateRoom } from '../features/multiplayer/hooks/useCreateRoom';

import type {
  CreateRoomInput,
  RoomMutationResult,
  RoomServiceResult,
} from '../features/multiplayer/types/multiplayer.types';

// =====================================================
// PAGE PROPS
// =====================================================

interface CreateRoomPageProps {
  onBack: () => void;
  onRoomCreated?: (room: RoomMutationResult) => void;
}

// =====================================================
// CREATE ROOM PAGE
// =====================================================

export default function CreateRoomPage({
  onBack,
  onRoomCreated,
}: CreateRoomPageProps) {
  const {
    createRoom,
    isCreating,
  } = useCreateRoom();

  // ===================================================
  // CREATE ROOM
  // ===================================================

  async function handleCreateRoom(
    settings: CreateRoomInput,
  ): Promise<RoomServiceResult<RoomMutationResult>> {
    const result = await createRoom(settings);

    if (result.success) {
      onRoomCreated?.(result.data);
    }

    return result;
  }

  // ===================================================
  // BACK NAVIGATION
  // ===================================================

  function handleBack(): void {
    if (isCreating) {
      return;
    }

    onBack();
  }

  // ===================================================
  // PAGE
  // ===================================================

  return (
    <div className="min-h-dvh bg-[#FFF9F0] text-[#20202A]">
      <header
        className="
          mx-auto flex max-w-5xl items-center
          justify-between gap-3
          px-4 py-5 sm:px-6
        "
      >
        <button
          type="button"
          onClick={handleBack}
          disabled={isCreating}
          aria-label="Online Arena'ya dön"
          className="
            inline-flex min-h-11 items-center
            gap-2 rounded-xl
            border-2 border-[#20202A]
            bg-white px-3 py-2 font-bold
            shadow-[2px_2px_0px_#20202A]
            transition-colors hover:bg-[#F0E7FF]
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-[#7C3AED]
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <ArrowLeft size={20} aria-hidden="true" />

          <span className="hidden sm:inline">
            Online Arena
          </span>
        </button>

        <span className="text-lg font-extrabold sm:text-xl">
          Karar Arenası
        </span>

        <Swords
          size={28}
          className="shrink-0 text-[#7C3AED]"
          aria-hidden="true"
        />
      </header>

      <main
        className="
          mx-auto flex max-w-xl flex-col
          gap-8 px-4 pb-12 pt-4
          sm:px-6 sm:pt-8
        "
      >
        <section
          className="
            flex flex-col items-center
            gap-4 text-center
          "
        >
          <div
            className="
              flex h-20 w-20 items-center
              justify-center rounded-2xl
              border-2 border-[#20202A]
              bg-[#FFD166]
              shadow-[4px_4px_0px_#20202A]
            "
          >
            <Settings
              size={42}
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </div>

          <h1
            className="
              text-4xl font-extrabold
              tracking-tight sm:text-5xl
            "
          >
            Arenanı Kur!
          </h1>

          <p
            className="
              max-w-md text-base leading-relaxed
              text-[#66616E] sm:text-lg
            "
          >
            Oyun kurallarını belirle, arkadaşlarını
            davet et ve birlikte karar vermeye başla.
          </p>
        </section>

        <RoomSettingsForm
          onSubmit={
            onRoomCreated
              ? handleCreateRoom
              : undefined
          }
        />

        <button
          type="button"
          onClick={handleBack}
          disabled={isCreating}
          className="
            mx-auto rounded-lg px-4 py-2
            text-sm font-bold text-[#66616E]
            transition-colors
            hover:text-[#7C3AED]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#7C3AED]
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Online Arena'ya Dön
        </button>
      </main>
    </div>
  );
}
