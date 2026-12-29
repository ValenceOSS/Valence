type SectionIndexEntry = {
  id: string;
  label: string;
  note?: string | undefined;
};

type SectionIndexProps = {
  label: string;
  sections: readonly SectionIndexEntry[];
  className?: string | undefined;
};

export type { SectionIndexEntry, SectionIndexProps };
