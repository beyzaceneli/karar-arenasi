import { describe, expect, it, beforeEach } from 'vitest';
import { loadGuestUpgrade, saveGuestUpgrade, clearGuestUpgrade, matchesGuestUpgrade } from './auth.storage';

const record = { userId: 'user-a', email: 'a@example.com', startedAt: 123 };

describe('guest upgrade storage', () => {
  beforeEach(() => localStorage.clear());
  it('starts empty', () => expect(loadGuestUpgrade()).toBeNull());
  it('round trips a valid record', () => {
    expect(saveGuestUpgrade(record)).toBe(true);
    expect(loadGuestUpgrade()).toEqual(record);
  });
  it('clears a record', () => {
    saveGuestUpgrade(record);
    expect(clearGuestUpgrade()).toBe(true);
    expect(loadGuestUpgrade()).toBeNull();
  });
  it.each([{userId: ''}, {email: 'invalid'}, {startedAt: 0}])('rejects invalid record %j', patch => {
    expect(saveGuestUpgrade({...record, ...patch})).toBe(false);
  });
  it('matches the same record', () => expect(matchesGuestUpgrade(record, {...record})).toBe(true));
  it.each([{userId: 'user-b'}, {email: 'b@example.com'}, {startedAt: 124}])('rejects changed record %j', patch => {
    expect(matchesGuestUpgrade(record, {...record, ...patch})).toBe(false);
  });
  it('rejects missing records', () => {
    expect(matchesGuestUpgrade(null, record)).toBe(false);
    expect(matchesGuestUpgrade(record, null)).toBe(false);
  });
});
