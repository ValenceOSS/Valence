type LiquidLogoTheme = 'dark' | 'light';

type LiquidLogoLook = {
  src: string;
  theme: LiquidLogoTheme;
  isStill: boolean;
};

type LiquidLogoProps = {
  src?: string;
  className?: string;
};

export type { LiquidLogoLook, LiquidLogoProps, LiquidLogoTheme };
