import { tokens } from '@ValenceTv/theme/tokens';

const LIST_WIDTH = 600;

const ACCOUNT_LAYOUT = {
  listWidth: LIST_WIDTH,
  paneLeft: tokens.space.edge + LIST_WIDTH + tokens.space.xl,
  top: tokens.space.xl,
  room: tokens.space.lg,
} as const;

export { ACCOUNT_LAYOUT };
