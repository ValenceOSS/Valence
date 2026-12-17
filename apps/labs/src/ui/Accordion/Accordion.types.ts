import type { ReactNode } from 'react';

type AccordionEntry = { value: string; title: ReactNode; children: ReactNode };

type AccordionProps = {
  items: readonly AccordionEntry[];
  defaultValue?: string | null;
  className?: string;
};

export type { AccordionEntry, AccordionProps };
