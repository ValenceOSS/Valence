const BRAND_COLOURS = {
  blue: {
    name: 'Valence Blue',
    hex: '#315EF1',
    mark: '#FFFFFF',
    use: 'The brand: the mark, buttons and highlights',
  },
  ink: {
    name: 'Ink',
    hex: '#1E1E20',
    mark: '#F2F2F4',
    use: 'Text and the mark on light grounds',
  },
  black: {
    name: 'Black',
    hex: '#090909',
    mark: '#315EF1',
    use: 'Dark grounds, with the mark in blue',
  },
  paper: {
    name: 'Paper',
    hex: '#F2F2F4',
    mark: '#1E1E20',
    use: 'Light grounds, print and posters',
  },
  white: {
    name: 'White',
    hex: '#FFFFFF',
    mark: '#315EF1',
    use: 'The mark and text on blue and dark grounds',
  },
  dev: {
    name: 'Dev orange',
    hex: '#FF4D2E',
    mark: '#FFFFFF',
    use: 'Development servers only, never the brand',
  },
} as const;

export { BRAND_COLOURS };
