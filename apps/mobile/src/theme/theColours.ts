type Colours = {
  accent: string;
  accentContrast: string;
  border: string;
  danger: string;
  highlight: string;
  surface: string;
  surfaceRaised: string;
  text: string;
  textMuted: string;
};

const theColours: Record<'light' | 'dark', Colours> = {
  light: {
    accent: '#303c51',
    accentContrast: '#ffffff',
    border: '#d7d7d9',
    danger: '#c13c3b',
    highlight: '#8d6800',
    surface: '#f2f2f4',
    surfaceRaised: '#ffffff',
    text: '#1e1e20',
    textMuted: '#848486',
  },
  dark: {
    accent: '#ebebeb',
    accentContrast: '#090909',
    border: '#272727',
    danger: '#ea6a64',
    highlight: '#f5d589',
    surface: '#090909',
    surfaceRaised: '#1a1a1a',
    text: '#ebebeb',
    textMuted: '#8e8e8e',
  },
};

export type { Colours };

export { theColours };
