type SectionRowProps<Section extends string> = {
  sections: readonly { id: Section; label: string }[];
  chosen: Section;
  onChoose: (section: Section) => void;
  onFocus?: () => void;
};

export type { SectionRowProps };
