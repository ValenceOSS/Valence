import type { ReactNode } from 'react';

type TitleHold = {
  label: string;
  onHold: () => void;
};

type AShelfOfThings = {
  title: string;
  onSeeAll?: () => void;
  titleHold?: TitleHold;
  children: ReactNode;
  items?: never;
};

type AShelfOfItems<Item> = {
  title: string;
  onSeeAll?: () => void;
  titleHold?: TitleHold;
  items: readonly Item[];
  keyOf: (item: Item) => string;
  drawn: (item: Item, at: number) => ReactNode;
  cardWidth?: number;
  children?: never;
};

type AShelfProps<Item> = AShelfOfThings | AShelfOfItems<Item>;

export type { AShelfProps, TitleHold };
