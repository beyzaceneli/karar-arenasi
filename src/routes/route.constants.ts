
export const ROUTES = {
  HOME: '/',
  SOLO: '/solo',
  AUTH: '/auth',
  ONLINE: '/online',
  RESET_PASSWORD: '/reset-password',
  UPGRADE_ACCOUNT: '/upgrade-account',
} as const;

export type AppRoute =
  (typeof ROUTES)[keyof typeof ROUTES];
