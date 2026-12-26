
import {
  Crown,
  DoorOpen,
  LoaderCircle,
  LogOut,
  Timer,
  UserRound,
  UsersRound,
} from 'lucide-react';

import Button from '../../../components/Button';

import type {
  Room,
  RoomStatus,
} from '../types/multiplayer.types';

// =====================================================
// COMPONENT PROPS
// =====================================================

interface ActiveRoomCardProps {
  room: Room;
  isHost: boolean;
  isLeaving: boolean;
  canLeaveRoom: boolean;
  onReturnToRoom: () => void;
  onLeaveRoom: () => void;
}

// =====================================================
// ROOM STATUS LABELS
// =====================================================

const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  waiting: 'Bekleniyor',
  playing: 'Oyun devam ediyor',
  completed: 'Tamamlandı',
  closed: 'Kapatıldı',
};

const ROOM_STATUS_STYLES: Record<RoomStatus, string> = {
  waiting: 'bg-[#FFD166] text-[#20202A]',
  playing: 'bg-[#F0E7FF] text-[#7C3AED]',
  completed: 'bg-[#A7F3D0] text-[#20202A]',
  closed: 'bg-gray-200 text-gray-600',
};

// =====================================================
// ACTIVE ROOM CARD
// =====================================================

export default function ActiveRoomCard({
  room,
  isHost,
  isLeaving,
  canLeaveRoom,
  onReturnToRoom,
  onLeaveRoom,
}: ActiveRoomCardProps) {
  const votingDurationLabel =
    room.votingDuration === null
      ? 'Sınırsız'
      : `${room.votingDuration} saniye`;

  const isClosed = room.status === 'closed';

  return (
    <section
      aria-label="Aktif odan"
      aria-busy={isLeaving}
      className="
        flex min-w-0 flex-col gap-5
        rounded-2xl border-2
        border-[#20202A]
        bg-[#DDF8EA] p-5
        shadow-[4px_4px_0px_#20202A]
        sm:p-6
      "
    >
      {/* Card header */}
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div className="flex items-center gap-2">
          <DoorOpen
            size={24}
            className="shrink-0"
            aria-hidden="true"
          />

          <h2 className="text-lg font-extrabold">
            Aktif Odan
          </h2>
        </div>

        <span
          className={`
            rounded-lg border border-[#20202A]
            px-3 py-1 text-xs font-bold
            ${ROOM_STATUS_STYLES[room.status]}
          `}
        >
          {ROOM_STATUS_LABELS[room.status]}
        </span>
      </div>

      {/* Room name and role */}
      <div className="flex min-w-0 flex-col gap-2">
        <h3
          className="
            break-words text-2xl
            font-extrabold sm:text-3xl
          "
        >
          {room.name}
        </h3>

        <div
          className="
            flex items-center gap-2
            text-sm font-bold text-[#66616E]
          "
        >
          {isHost ? (
            <Crown
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />
          ) : (
            <UserRound
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />
          )}

          {isHost
            ? 'Oda sahibisin'
            : 'Oda üyesisin'}
        </div>
      </div>

      {/* Room settings */}
      <dl className="grid grid-cols-2 gap-3">
        <div
          className="
            flex min-w-0 flex-col gap-2
            rounded-xl border border-[#20202A]
            bg-white p-3
          "
        >
          <dt
            className="
              flex flex-wrap items-center gap-2
              text-xs font-bold text-[#66616E]
            "
          >
            <UsersRound
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />

            Kapasite
          </dt>

          <dd className="text-base font-extrabold">
            {room.maxPlayers} oyuncu
          </dd>
        </div>

        <div
          className="
            flex min-w-0 flex-col gap-2
            rounded-xl border border-[#20202A]
            bg-white p-3
          "
        >
          <dt
            className="
              flex flex-wrap items-center gap-2
              text-xs font-bold text-[#66616E]
            "
          >
            <Timer
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />

            Oylama süresi
          </dt>

          <dd className="text-base font-extrabold">
            {votingDurationLabel}
          </dd>
        </div>
      </dl>

      {/* Invite code */}
      <div
        className="
          rounded-xl border-2
          border-[#20202A]
          bg-white p-4 text-center
        "
      >
        <p
          className="
            mb-2 text-sm font-bold
            text-[#66616E]
          "
        >
          Davet Kodu
        </p>

        <p
          className="
            select-all break-all
            font-mono text-2xl
            font-extrabold tracking-widest
            sm:text-3xl
          "
        >
          {room.inviteCode}
        </p>
      </div>

      {/* Room actions */}
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          disabled={isLeaving || isClosed}
          onClick={onReturnToRoom}
        >
          <span
            className="
              flex items-center
              justify-center gap-2
            "
          >
            <DoorOpen
              size={22}
              aria-hidden="true"
            />

            Odama Dön
          </span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          fullWidth
          disabled={
            isLeaving ||
            !canLeaveRoom ||
            isClosed ||
            room.status === 'playing'
          }
          onClick={onLeaveRoom}
        >
          <span
            className="
              flex items-center justify-center
              gap-2 text-red-700
            "
          >
            {isLeaving ? (
              <LoaderCircle
                size={20}
                className="
                  animate-spin
                  motion-reduce:animate-none
                "
                aria-hidden="true"
              />
            ) : (
              <LogOut
                size={20}
                aria-hidden="true"
              />
            )}

            {isLeaving
              ? 'Odadan Ayrılınıyor...'
              : 'Odadan Ayrıl'}
          </span>
        </Button>
      </div>

      {/* Playing room notice */}
      {room.status === 'playing' && (
        <p
          className="
            rounded-lg bg-[#FFF1C9]
            p-3 text-center text-xs
            font-medium text-[#66616E]
          "
        >
          Turnuva sırasında odadan ayrılma
          şu anda desteklenmiyor.
          Odana dönerek oyuna devam edebilirsin.
        </p>
      )}

      {/* Membership notice */}
      <p
        className="
          text-center text-xs
          leading-relaxed text-[#66616E]
        "
      >
        Yeni bir arena oluşturmak veya başka
        bir arenaya katılmak için önce mevcut
        odandan ayrılmalısın.
      </p>
    </section>
  );
}
