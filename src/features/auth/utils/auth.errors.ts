
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  guest_session_required:
  'Bu işlem için misafir olarak giriş yapmalısın.',

guest_upgrade_user_mismatch:
  'Hesabın değişmiş olabilir. Lütfen üyelik işlemini tekrar kontrol et.',

guest_upgrade_email_not_verified:
  'Devam etmeden önce e-posta adresini doğrulamalısın.',
  invalid_credentials:
    'E-posta adresi veya şifre hatalı.',

  email_not_confirmed:
    'Lütfen önce e-posta adresini doğrula.',

  user_already_exists:
    'Bu e-posta adresi kullanılıyor.',

  email_exists:
    'Bu e-posta adresi kullanılıyor.',

  weak_password:
    'Şifren yeterince güçlü değil.',

  email_address_invalid:
    'Geçersiz e-posta adresi.',

  signup_disabled:
    'Şu anda yeni üyelik oluşturulamıyor.',

  anonymous_provider_disabled:
    'Misafir girişi şu anda kullanılamıyor.',

  over_request_rate_limit:
    'Çok fazla işlem yaptın. Lütfen biraz sonra tekrar dene.',

  over_email_send_rate_limit:
    'Çok fazla e-posta isteği gönderildi. Lütfen biraz bekle.',

  session_not_found:
    'Oturumun bulunamadı. Lütfen tekrar giriş yap.',

  session_expired:
    'Oturumunun süresi doldu. Lütfen tekrar giriş yap.',

  refresh_token_not_found:
    'Oturumun geçersiz. Lütfen tekrar giriş yap.',

  otp_expired:
    'Bağlantının süresi dolmuş. Lütfen yeni bir bağlantı iste.',

  same_password:
    'Yeni şifren mevcut şifrenden farklı olmalıdır.',

  reauthentication_needed:
    'Bu işlem için kimliğini tekrar doğrulaman gerekiyor.',

  captcha_failed:
    'Güvenlik doğrulaması başarısız oldu. Lütfen tekrar dene.',

  request_timeout:
    'İstek zaman aşımına uğradı. Lütfen tekrar dene.',

  unexpected_failure:
    'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.',
};

const DEFAULT_AUTH_ERROR =
  'Bir hata oluştu. Lütfen tekrar dene.';

export function getAuthErrorMessage(
  error: unknown
): string {
  if (
    typeof error !== 'object' ||
    error === null
  ) {
    return DEFAULT_AUTH_ERROR;
  }

  if (
    'code' in error &&
    typeof error.code === 'string' &&
    Object.hasOwn(AUTH_ERROR_MESSAGES, error.code)
  ) {
    return AUTH_ERROR_MESSAGES[error.code];
  }

  if (
    'name' in error &&
    error.name === 'AuthRetryableFetchError'
  ) {
    return 'Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dene.';
  }

  return DEFAULT_AUTH_ERROR;
}

const DEFINITIVE_UPGRADE_ERROR_CODES =
  new Set([
    'email_exists',
    'user_already_exists',
    'email_address_invalid',
    'validation_failed',
  ]);

export function isDefinitiveUpgradeError(
  error: unknown
): boolean {
  if (
    typeof error !== 'object' ||
    error === null
  ) {
    return false;
  }

  if (
    !('code' in error) ||
    typeof error.code !== 'string'
  ) {
    return false;
  }

  return DEFINITIVE_UPGRADE_ERROR_CODES.has(
    error.code
  );
}
