import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';

type CalendarPageProps = {
  onOpen: (entry: CalendarEntry) => void;
  onTop: () => void;
  onBelow: () => void;
  isReady: boolean;
};

export type { CalendarPageProps };
