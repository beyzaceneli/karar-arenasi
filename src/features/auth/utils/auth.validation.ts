
export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 20;
export const MIN_PASSWORD_LENGTH = 8;

export function validateUsername(
  username: string
): string | null {
  const value = username.trim();

  if (!value) {
    return 'Lütfen kullanıcı adını gir.';
  }

  if (value.length < MIN_USERNAME_LENGTH) {
    return `Kullanıcı adı en az ${MIN_USERNAME_LENGTH} karakter olmalıdır.`;
  }

  if (value.length > MAX_USERNAME_LENGTH) {
    return `Kullanıcı adı en fazla ${MAX_USERNAME_LENGTH} karakter olabilir.`;
  }

  if (!/^[\p{L}\p{N}_ ]+$/u.test(value)) {
    return 'Kullanıcı adı yalnızca harf, rakam, boşluk ve alt çizgi içerebilir.';
  }

  return null;
}

export function validateEmail(
  email: string
): string | null {
  const value = email.trim();

  if (!value) {
    return 'Lütfen e-posta adresini gir.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(value)) {
    return 'Lütfen geçerli bir e-posta adresi gir.';
  }

  return null;
}

export function validateLoginPassword(
  password: string
): string | null {
  if (!password) {
    return 'Lütfen şifreni gir.';
  }

  return null;
}

export function validatePassword(
  password: string
): string | null {
  if (!password.trim()) {
    return 'Lütfen şifreni gir.';
  }

  if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
    return `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`;
  }

  return null;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword) {
    return 'Lütfen şifreni tekrar gir.';
  }

  if (password !== confirmPassword) {
    return 'Şifreler eşleşmiyor.';
  }

  return null;
}
