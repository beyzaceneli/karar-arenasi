
export type VotingDuration = 10 | 15 | 30 | 60 | 120 | null;

export type OptionPermission = 'host' | 'all';

export interface RoomSettings {
  name: string;
  maxPlayers: number;
  votingDuration: VotingDuration;
  optionPermission: OptionPermission;
}

export interface CreateRoomInput extends RoomSettings {
  visibility: 'private';
}

export type RoomSettingsErrors = Partial<
  Record<keyof RoomSettings, string>
>;
