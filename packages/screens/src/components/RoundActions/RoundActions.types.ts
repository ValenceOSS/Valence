import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type RoundActionChoice = {
  id: string;
  label: string;
  onChoose: () => void;
};

type RoundAction = {
  id: string;
  label: string;
  icon: Glyph;
  isChosen?: boolean;
  isDisabled?: boolean;
  isBusy?: boolean;
  onChoose: () => void;
  choices?: readonly RoundActionChoice[];
};

type RoundActionsProps = {
  label: string;
  actions: readonly RoundAction[];
  className?: string;
};

export type { RoundAction, RoundActionChoice, RoundActionsProps };
