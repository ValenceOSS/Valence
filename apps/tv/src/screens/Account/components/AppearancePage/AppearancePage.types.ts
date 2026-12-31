type AppearancePageProps = {
  language: string;
  onLanguage: (id: string) => void;
  isTurningNextTime: boolean;
  isThemeNextTime: boolean;
  onTop: () => void;
  onBelow: () => void;
};

export type { AppearancePageProps };
