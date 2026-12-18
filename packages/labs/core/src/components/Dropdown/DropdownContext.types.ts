import { type RefObject } from 'react';

type DropdownState = {
  open: boolean;
  trigger: RefObject<HTMLElement | null>;
  nested: boolean;
  point?: RefObject<{ x: number; y: number } | null>;
};

export type { DropdownState };
