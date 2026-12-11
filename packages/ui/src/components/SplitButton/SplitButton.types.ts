import type { ReactNode } from 'react';
import type { MenuOption } from '@ValenceUI/OptionMenu.types';

type SplitButtonTone = 'confirm' | 'secondary' | 'raised';

type SplitButtonChoice = {
  choiceLabel: string;
  choiceName: string;
  options: MenuOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  footer?: ReactNode;
};

type SplitButtonAction = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

type SplitButtonProps = {
  children: ReactNode;
  onClick: () => void;
  tone?: SplitButtonTone;
  endTone?: SplitButtonTone;
  size?: 'sm' | 'md' | 'lg' | 'play';
  shape?: 'joined' | 'parted';
  isDisabled?: boolean;
  className?: string;
} & (
  | (SplitButtonChoice & { then?: never })
  | {
      then: SplitButtonAction;
      choiceLabel?: never;
      choiceName?: never;
      options?: never;
      selectedId?: never;
      onSelect?: never;
      footer?: never;
    }
);

export type { SplitButtonAction, SplitButtonChoice, SplitButtonProps, SplitButtonTone };
