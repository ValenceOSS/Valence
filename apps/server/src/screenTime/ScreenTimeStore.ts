import type {
  ScreenTimeDay,
  ScreenTimeKind,
  ScreenTimeRules,
} from '@ValenceContracts/schemas/ScreenTime';

type HeldRules = { rules: ScreenTimeRules; lateUntil: Date | null };

type ScreenTimeStore = {
  rulesOf: (profileId: string) => Promise<HeldRules | null>;
  ruled: () => Promise<Map<string, HeldRules>>;
  setRules: (profileId: string, rules: ScreenTimeRules | null) => Promise<void>;
  putOffBedtime: (profileId: string, until: Date) => Promise<void>;
  daysOf: (profileId: string, days: readonly string[]) => Promise<ScreenTimeDay[]>;
  addUse: (profileId: string, day: string, kind: ScreenTimeKind, seconds: number) => Promise<void>;
  addExtra: (profileId: string, day: string, seconds: number) => Promise<void>;
};

export type { HeldRules, ScreenTimeStore };
