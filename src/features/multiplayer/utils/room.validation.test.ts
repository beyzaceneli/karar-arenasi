import { describe, expect, it } from 'vitest';
import { DEFAULT_ROOM_SETTINGS } from '../constants';
import { normalizeRoomCode, normalizeRoomSettings, validateMaxPlayers, validateOptionPermission, validateRoomCode, validateRoomName, validateRoomSettings, validateVotingDuration } from './room.validation';
describe('room validation', () => {
  it.each([2, 8, 16])('accepts capacity %s', value => { expect(validateMaxPlayers(value)).toBeNull(); });
  it.each([0, 1, 17, 2.5, NaN, Infinity])('rejects capacity %s', value => { expect(validateMaxPlayers(value)).not.toBeNull(); });
  it.each([10, 15, 30, 60, 120, null])('accepts duration %s', value => { expect(validateVotingDuration(value)).toBeNull(); });
  it.each([0, 5, 121, '30', undefined])('rejects duration %s', value => { expect(validateVotingDuration(value)).not.toBeNull(); });
  it.each(['host', 'all'])('accepts permission %s', value => { expect(validateOptionPermission(value)).toBeNull(); });
  it('rejects unknown permission', () => { expect(validateOptionPermission('admin')).not.toBeNull(); });
  it('checks name length after trim', () => { expect(validateRoomName(' '+ 'a'.repeat(40)+' ')).toBeNull(); expect(validateRoomName('a'.repeat(41))).not.toBeNull(); });
  it('normalizes defaults', () => { expect(validateRoomSettings(DEFAULT_ROOM_SETTINGS)).toEqual({}); expect(normalizeRoomSettings(DEFAULT_ROOM_SETTINGS)).toMatchObject({name:'Karar Arenası',visibility:'private'}); });
  it('normalizes ASCII invite code', () => { expect(normalizeRoomCode(' ab12cd ')).toBe('AB12CD'); expect(validateRoomCode(' ab12cd ')).toBeNull(); });
  it.each(['', 'ABC', 'ABCDEFG', 'AB!123', 'İB1234', 'AB 123'])('rejects invite %s', value => { expect(validateRoomCode(value)).not.toBeNull(); });
});
