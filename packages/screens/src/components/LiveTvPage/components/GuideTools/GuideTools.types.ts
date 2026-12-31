type GuideToolsProps = {
  search: string;
  onSearch: (search: string) => void;
  showing: string;
  onShow: (showing: string) => void;
  groups: readonly string[];
};

export type { GuideToolsProps };
