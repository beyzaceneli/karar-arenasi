import { ROUTES } from '../../../routes/route.constants';
import { normalizeRoomCode, validateRoomCode } from './room.validation';

export function createRoomInviteUrl(code: string): string {
  const normalized = normalizeRoomCode(code);
  if (validateRoomCode(normalized)) throw new Error('Geçersiz davet kodu.');
  const url = new URL(ROUTES.JOIN_ROOM, window.location.origin);
  url.searchParams.set('code', normalized);
  return url.toString();
}

export async function copyRoomInvite(value: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Pano kullanılamıyor.');
  await navigator.clipboard.writeText(value);
}

export async function shareRoomInvite(code: string): Promise<'shared' | 'copied' | 'cancelled'> {
  const url = createRoomInviteUrl(code);
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Karar Arenası', text: 'Arenama katıl!', url });
      return 'shared';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
    }
  }
  await copyRoomInvite(url);
  return 'copied';
}
