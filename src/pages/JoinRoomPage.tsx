
import {
  ArrowLeft,
  Swords,
  UsersRound,
} from 'lucide-react';

import JoinRoomForm from '../features/multiplayer/components/JoinRoomForm';

interface JoinRoomPageProps {
  onBack: () => void;
  initialRoomCode?: string;
  onJoinRoom?: (
    roomCode: string,
  ) => void | Promise<void>;
}

export default function JoinRoomPage({
  onBack,
  initialRoomCode,
  onJoinRoom,
}: JoinRoomPageProps) {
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
          onClick={onBack}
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
              bg-[#FF85A1]
              shadow-[4px_4px_0px_#20202A]
            "
          >
            <UsersRound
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
            Arenaya Katıl!
          </h1>

          <p
            className="
              max-w-md text-base leading-relaxed
              text-[#66616E] sm:text-lg
            "
          >
            Arkadaşından aldığın davet kodunu gir,
            arenaya katıl ve birlikte karar
            vermeye başla.
          </p>
        </section>

        <JoinRoomForm
          initialRoomCode={initialRoomCode}
          onSubmit={onJoinRoom}
        />

        <button
          type="button"
          onClick={onBack}
          className="
            mx-auto rounded-lg px-4 py-2
            text-sm font-bold text-[#66616E]
            transition-colors
            hover:text-[#7C3AED]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#7C3AED]
          "
        >
          Online Arena'ya Dön
        </button>
      </main>
    </div>
  );
}
