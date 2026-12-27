
export const ROUTES = {
  HOME: '/',
  SOLO: '/solo',
  AUTH: '/auth',
  ONLINE: '/online',
  PROFILE: '/profile',
  CREATE_ROOM: '/online/create',
  JOIN_ROOM: '/online/join',
  ROOM: '/online/room/:roomId',
  RESET_PASSWORD: '/reset-password',
  UPGRADE_ACCOUNT: '/upgrade-account',
} as const;

export type AppRoute =
  (typeof ROUTES)[keyof typeof ROUTES];
