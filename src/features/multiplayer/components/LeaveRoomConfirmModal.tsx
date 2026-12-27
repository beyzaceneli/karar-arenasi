
import ConfirmModal from '../../../components/ConfirmModal';

import type {
  Room,
} from '../types/multiplayer.types';

// =====================================================
// COMPONENT PROPS
// =====================================================

interface LeaveRoomConfirmModalProps {
  isOpen: boolean;
  room: Room | null;
  isHost: boolean;
  isLeaving: boolean;
  canLeaveRoom: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// =====================================================
// LEAVE ROOM DESCRIPTION
// =====================================================

function getLeaveRoomDescription(
  room: Room,
  isHost: boolean,
): string {
  const roomName = `"${room.name}"`;

  if (room.status === 'playing') {
    return 'Bu turnuvadan ayrılacaksın ve tekrar katılamayacaksın. ' + (isHost ? 'Oda sahipliği uygun oyuncuya devredilecek. ' : '') + 'Emin misin?';
  }

  if (isHost) {
    return (
      `${roomName} odasından ayrılmak üzeresin. ` +
      'Oda sahipliği uygun başka bir oyuncuya devredilir. ' +
      'Odada başka oyuncu kalmazsa oda kapatılır. ' +
      'Ayrılmak istediğine emin misin?'
    );
  }

  if (room.status === 'completed') {
    return (
      `${roomName} odasından ayrılmak üzeresin. ` +
      'Mevcut oda üyeliğin sona erecek. ' +
      'Ayrılmak istediğine emin misin?'
    );
  }

  return (
    `${roomName} odasından ayrılmak üzeresin. ` +
    'Mevcut oda üyeliğin sona erecek. ' +
    'Oda açık ve katılıma uygunsa davet koduyla ' +
    'tekrar katılabilirsin. ' +
    'Ayrılmak istediğine emin misin?'
  );
}

// =====================================================
// LEAVE ROOM CONFIRM MODAL
// =====================================================

export default function LeaveRoomConfirmModal({
  isOpen,
  room,
  isHost,
  isLeaving,
  canLeaveRoom,
  onConfirm,
  onCancel,
}: LeaveRoomConfirmModalProps) {
  const canConfirm =
    room !== null &&
    canLeaveRoom &&
    !isLeaving &&
    (
      room.status === 'waiting' ||
      room.status === 'completed' ||
      room.status === 'playing'
    );

  function handleConfirm(): void {
    if (!isOpen || !canConfirm) {
      return;
    }

    onConfirm();
  }

  function handleCancel(): void {
    if (isLeaving) {
      return;
    }

    onCancel();
  }

  return (
    <ConfirmModal
      isOpen={isOpen && canConfirm}
      title="Odadan Ayrıl"
      description={
        room
          ? getLeaveRoomDescription(room, isHost)
          : ''
      }
      confirmText="Odadan Ayrıl"
      cancelText="Vazgeç"
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );
}
