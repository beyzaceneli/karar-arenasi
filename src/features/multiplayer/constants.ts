
import type {
  RoomSettings,
  VotingDuration,
  OptionPermission,
} from './types/multiplayer.types';

export const MIN_PLAYERS = 2;

export const MAX_PLAYERS = 16;

export const MAX_ROOM_NAME_LENGTH = 40;

export const ROOM_CODE_LENGTH = 6;

export const DEFAULT_ROOM_NAME = 'Karar Arenası';

export const VOTING_DURATION_OPTIONS: {
  value: VotingDuration;
  label: string;
}[] = [
  { value: 10, label: '10 sn' },
  { value: 15, label: '15 sn' },
  { value: 30, label: '30 sn' },
  { value: 60, label: '60 sn' },
  { value: 120, label: '120 sn' },
  { value: null, label: 'Sınırsız' },
];

export const OPTION_PERMISSION_OPTIONS: {
  value: OptionPermission;
  label: string;
  description: string;
}[] = [
  {
    value: 'host',
    label: 'Sadece Oda Sahibi',
    description: 'Seçenekleri yalnızca oda sahibi ekleyebilir.',
  },
  {
    value: 'all',
    label: 'Tüm Oyuncular',
    description: 'Her oyuncu kendi seçeneklerini ekleyebilir.',
  },
];

export const DEFAULT_ROOM_SETTINGS: Readonly<RoomSettings> = {
  name: '',
  maxPlayers: 8,
  votingDuration: 30,
  optionPermission: 'all',
};
