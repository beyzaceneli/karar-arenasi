import { describe, expect, it } from 'vitest';
import { createAuthRedirectPath, getAuthReturnPath, getRoomCodeFromSearch, getRoomPath, getSafeReturnPath, isValidRoomId } from './route.utils';
import { ROUTES } from './route.constants';
const id = 'ABCDEF12-3456-4789-ABCD-123456789012';
describe('safe navigation', () => {
  it.each([null, undefined, 42, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/auth', '/unknown', '/online/room/not-a-uuid'])('rejects %s', value => {
    expect(getSafeReturnPath(value)).toBe(ROUTES.ONLINE);
  });
  it.each([ROUTES.ONLINE, ROUTES.PROFILE, ROUTES.CREATE_ROOM, ROUTES.JOIN_ROOM])('allows %s', path => {
    expect(getSafeReturnPath(path)).toBe(path);
  });
  it('normalizes room UUID and drops query and hash', () => {
    expect(isValidRoomId(id)).toBe(true);
    expect(getSafeReturnPath(`/online/room/${id}?x=1#x`)).toBe(getRoomPath(id));
    expect(getRoomPath(id)).toBe(`/online/room/${id.toLowerCase()}`);
  });
  it('rejects malformed UUID', () => { expect(getRoomPath('bad')).toBe(ROUTES.ONLINE); });
  it('preserves a valid invitation through auth', () => {
    const path = createAuthRedirectPath('/online/join?code=ab12cd&other=1');
    expect(getAuthReturnPath(path.slice(path.indexOf('?')))).toBe('/online/join?code=AB12CD');
  });
  it.each(['?code=ABC', '?code=ABC!23', '?code=ABCDEFG', ''])('rejects bad invitation %s', query => {
    expect(getRoomCodeFromSearch(query)).toBe('');
  });
});
