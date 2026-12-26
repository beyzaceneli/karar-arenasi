import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Crown,
  RefreshCw,
  Swords,
  UsersRound,
  Wifi,
  WifiOff,
} from 'lucide-react';

import Button from '../components/Button';

import { useRoom } from '../features/multiplayer/hooks/useRoom';

import { useAuth } from '../features/auth/hooks/useAuth';
import { useLeaveRoom } from '../features/multiplayer/hooks/useLeaveRoom';
import RoomInviteCard from '../features/multiplayer/components/RoomInviteCard';
import RoomSettingsSummary from '../features/multiplayer/components/RoomSettingsSummary';
import LeaveRoomConfirmModal from '../features/multiplayer/components/LeaveRoomConfirmModal';
import { ROUTES } from '../routes/route.constants';

// =====================================================
// PAGE PROPS
// =====================================================

interface LobbyPageProps {
  onBack: () => void;
}

// =====================================================
// LOBBY PAGE
// =====================================================

export default function LobbyPage({
  onBack,
}: LobbyPageProps) {
  const {
    roomDetails,
    connectionStatus,
    isRefreshing,
    isConnected,
    realtimeError,
    refresh,
  } = useRoom();

  const { user } = useAuth();
  const navigate = useNavigate();
  const room = roomDetails.room;
  const player = roomDetails.players.find((item) => item.userId === user?.id);
  const canLeave = player?.status === 'active' && (room.status === 'waiting' || room.status === 'completed') && !isRefreshing;
  const { isLeaving, error: leaveError, leaveRoom, clearError } = useLeaveRoom(room.id, user?.id, canLeave, () => navigate(ROUTES.ONLINE, { replace: true }));
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);
  const target = `${user?.id}:${room.id}:${room.hostId}:${room.status}`;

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
          onClick={onBack}
          disabled={isLeaving}
          aria-label="Online Arena'ya dön"
          className="
            inline-flex min-h-11 items-center
            gap-2 rounded-xl
            border-2 border-[#20202A]
            bg-white px-3 py-2 font-bold
            shadow-[2px_2px_0px_#20202A]
            hover:bg-[#F0E7FF]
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
          gap-6 px-4 pb-12 pt-6 sm:px-6
        "
        aria-busy={isRefreshing || isLeaving}
      >
        {/* Room information */}
        <section
          className="
            flex flex-col gap-4 rounded-2xl
            border-2 border-[#20202A]
            bg-[#DDF8EA] p-6
            shadow-[4px_4px_0px_#20202A]
          "
        >
          <div
            className="flex items-center gap-2 text-sm font-bold"
            role="status"
          >
            {isConnected ? (
              <Wifi
                size={18}
                className="text-green-700"
                aria-hidden="true"
              />
            ) : (
              <WifiOff
                size={18}
                className="text-amber-700"
                aria-hidden="true"
              />
            )}

            {isConnected
              ? 'Canlı bağlantı aktif'
              : connectionStatus === 'connecting' ||
                  connectionStatus === 'reconnecting'
                ? 'Bağlantı kuruluyor...'
                : 'Canlı bağlantı aktif değil'}
          </div>

          <h1 className="break-words text-3xl font-extrabold">
            {roomDetails.room.name}
          </h1>

          <div
            className="
              flex items-center gap-2
              font-bold text-[#66616E]
            "
          >
            <UsersRound
              size={20}
              aria-hidden="true"
            />

            {roomDetails.players.length}/
            {roomDetails.room.maxPlayers} oyuncu
          </div>

          <RoomInviteCard key={room.inviteCode} code={room.inviteCode} disabled={room.status !== 'waiting' || isLeaving} />
        </section>

        {/* Realtime warning */}
        {realtimeError && !isConnected && (
          <p
            role="status"
            className="
              rounded-xl bg-[#FFF1C9]
              p-4 text-sm
            "
          >
            {realtimeError.message}
          </p>
        )}

        <RoomSettingsSummary room={room} />

        {/* Players */}
        <section
          className="
            rounded-2xl border-2 border-[#20202A]
            bg-white p-5
            shadow-[3px_3px_0px_#20202A]
          "
        >
          <h2 className="mb-4 text-xl font-extrabold">
            Oyuncular
          </h2>

          <ul className="flex flex-col gap-3">
            {roomDetails.players.map((player) => (
              <li
                key={player.id}
                className="
                  flex items-center gap-3
                  rounded-xl border border-[#20202A]
                  bg-[#FFF9F0] p-3
                "
              >
                <UsersRound
                  size={20}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span className="min-w-0 flex-1 break-words font-bold">
                  {player.username ?? 'Oyuncu'}
                </span>

                {player.isHost && (
                  <span
                    className="
                      flex shrink-0 items-center gap-1
                      rounded-md bg-[#FFD166]
                      px-2 py-1 text-xs font-bold
                    "
                  >
                    <Crown
                      size={14}
                      aria-hidden="true"
                    />
                    Oda Sahibi
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Temporary lobby notice */}
        <section
          className="
            rounded-xl border-2 border-[#20202A]
            bg-[#F0E7FF] p-4 text-center
          "
        >
          <p className="font-extrabold">
            Oda bağlantısı hazır!
          </p>

          <p className="mt-2 text-sm text-[#66616E]">
            Hazır olma, seçenek ekleme ve turnuva
            başlatma özellikleri sonraki aşamada
            eklenecek.
          </p>
        </section>

        <Button
          variant="outline"
          fullWidth
          disabled={isRefreshing || isLeaving}
          onClick={() => void refresh()}
        >
          <span className="flex items-center justify-center gap-2">
            <RefreshCw
              size={18}
              className={
                isRefreshing
                  ? 'animate-spin motion-reduce:animate-none'
                  : ''
              }
              aria-hidden="true"
            />

            {isRefreshing
              ? 'Yenileniyor...'
              : 'Oda Bilgilerini Yenile'}
          </span>
        </Button>

        {leaveError && <p role="alert" className="rounded-xl bg-[#FFE3EC] p-4 text-sm">{leaveError.message}</p>}
        <Button variant="danger" fullWidth disabled={!canLeave || isLeaving} onClick={() => { clearError(); setConfirmTarget(target); }}>
          {isLeaving ? 'Ayrılınıyor...' : 'Odadan Ayrıl'}
        </Button>
        {room.status === 'playing' && <p className="text-sm text-[#66616E]">Turnuva sırasında ayrılma henüz desteklenmiyor.</p>}
        <LeaveRoomConfirmModal isOpen={confirmTarget === target} room={room} isHost={room.hostId === user?.id} isLeaving={isLeaving} canLeaveRoom={canLeave} onCancel={() => setConfirmTarget(null)} onConfirm={() => { setConfirmTarget(null); void leaveRoom(); }} />
        <p className="text-center text-xs text-[#66616E]">
          Online Arena'ya dönmek odadan ayrılmanı sağlamaz.
        </p>
      </main>
    </div>
  );
}
