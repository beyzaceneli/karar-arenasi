import { describe, expect, it } from 'vitest';
import { validateUsername, validateEmail, validatePassword, validateConfirmPassword, validateLoginPassword } from './auth.validation';
import { getAuthErrorMessage, isDefinitiveUpgradeError } from './auth.errors';

describe('auth validation', () => {
  it.each(['', '  ', 'ab', 'a'.repeat(21), 'abc!', '<script>'])('rejects username %s', value => expect(validateUsername(value)).not.toBeNull());
  it.each(['abc', ' Türkçe_1 ', 'a'.repeat(20)])('accepts username %s', value => expect(validateUsername(value)).toBeNull());
  it.each(['', 'a@b', 'a b@example.com', 'a@@example.com'])('rejects email %s', value => expect(validateEmail(value)).not.toBeNull());
  it('accepts trimmed email', () => expect(validateEmail(' a@example.com ')).toBeNull());
  it.each(['', '1234567', '        '])('rejects password %s', value => expect(validatePassword(value)).not.toBeNull());
  it('accepts eight characters', () => expect(validatePassword('12345678')).toBeNull());
  it('requires login password', () => expect(validateLoginPassword('')).not.toBeNull());
  it('rejects mismatched confirmation', () => expect(validateConfirmPassword('12345678', '12345679')).not.toBeNull());
  it('accepts matching confirmation', () => expect(validateConfirmPassword('12345678', '12345678')).toBeNull());
  it('does not expose unknown server messages', () => expect(getAuthErrorMessage({ message: 'private details' })).not.toContain('private details'));
  it('handles inherited property names safely', () => expect(typeof getAuthErrorMessage({ code: 'constructor' })).toBe('string'));
  it('distinguishes definitive upgrade failures', () => { expect(isDefinitiveUpgradeError({ code: 'email_exists' })).toBe(true); expect(isDefinitiveUpgradeError({ code: 'request_timeout' })).toBe(false); });
});
