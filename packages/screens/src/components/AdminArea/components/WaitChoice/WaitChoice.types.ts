import type { WaitOption } from "@ValenceScreens/admin/WaitOption";

type WaitChoiceProps = {
  label: string;
  choices: readonly WaitOption[];
  value: number | null | undefined;
  most: number;
  lead?: WaitOption;
  leadWait?: number | null;
  onChange: (next: number | null | undefined) => void;
};

export type { WaitChoiceProps };
