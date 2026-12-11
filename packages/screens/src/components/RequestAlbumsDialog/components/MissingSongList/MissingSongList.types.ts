import type { MissingSongToAsk } from '@ValenceClient/requests/MissingSongToAsk';

type MissingSongListProps = {
  songs: readonly MissingSongToAsk[];
  leftOut: ReadonlySet<string>;
  isAsking: boolean;
  onToggle: (key: string) => void;
};

export type { MissingSongListProps };
