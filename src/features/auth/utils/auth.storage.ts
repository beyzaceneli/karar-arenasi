
import {
  getStorageItem,
  setStorageItem,
  removeStorageItem,
} from '../../../utils/storage.utils';

import type {
  GuestUpgradeState,
} from '../types/auth.types';

import {
  validateEmail,
} from './auth.validation';

const GUEST_UPGRADE_STORAGE_KEY =
  'karar-arenasi:guest-upgrade:v1';

function isValidGuestUpgrade(
  value: unknown
): value is GuestUpgradeState {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  if (
    !('userId' in value) ||
    typeof value.userId !== 'string' ||
    !value.userId.trim()
  ) {
    return false;
  }

  if (
    !('email' in value) ||
    typeof value.email !== 'string' ||
    validateEmail(value.email) !== null
  ) {
    return false;
  }

  if (
    !('startedAt' in value) ||
    typeof value.startedAt !== 'number' ||
    !Number.isSafeInteger(value.startedAt) ||
    value.startedAt <= 0
  ) {
    return false;
  }

  return true;
}

export function loadGuestUpgrade():
  GuestUpgradeState | null {
  const value = getStorageItem<unknown>(
    GUEST_UPGRADE_STORAGE_KEY
  );

  if (!isValidGuestUpgrade(value)) {
    return null;
  }

  return {
    userId: value.userId,
    email: value.email.trim(),
    startedAt: value.startedAt,
  };
}

export function saveGuestUpgrade(
  state: GuestUpgradeState
): boolean {
  if (!isValidGuestUpgrade(state)) {
    return false;
  }

  return setStorageItem(
    GUEST_UPGRADE_STORAGE_KEY,
    {
      userId: state.userId,
      email: state.email.trim(),
      startedAt: state.startedAt,
    }
  );
}

export function clearGuestUpgrade(): boolean {
  return removeStorageItem(
    GUEST_UPGRADE_STORAGE_KEY
  );
}

export function matchesGuestUpgrade(
  expected: GuestUpgradeState | null,
  actual: GuestUpgradeState | null
): boolean {
  return expected !== null && actual !== null &&
    expected.userId === actual.userId &&
    expected.email === actual.email &&
    expected.startedAt === actual.startedAt;
}
