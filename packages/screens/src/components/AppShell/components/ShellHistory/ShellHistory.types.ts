import type { RouterHistory } from '@tanstack/react-router';

type ShellHistoryProps = {
  history: Pick<RouterHistory, 'location' | 'subscribe' | 'back' | 'forward'>;
};

export type { ShellHistoryProps };
