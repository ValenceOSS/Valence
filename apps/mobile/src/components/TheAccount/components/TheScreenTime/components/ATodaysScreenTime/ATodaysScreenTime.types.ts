import type { MoreTime, ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';

type ATodaysScreenTimeProps = {
  name: string;
  today: ScreenTimeStanding;
  giving: MoreTime['minutes'] | null;
  onGiveMore: (minutes: MoreTime['minutes']) => void;
};

export type { ATodaysScreenTimeProps };
