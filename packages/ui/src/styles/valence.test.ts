import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const stylesheet = readFileSync('src/styles/valence.css', 'utf8');

describe('the Valence stylesheet', () => {
  it('tells Tailwind where ValenceUI lives', () => {
    expect(stylesheet).toMatch(/@source\s+'\.\.\/?'/);
  });

  it('reaches its fonts beside itself, so any host that imports it gets them', () => {
    expect(stylesheet).toContain("url('../fonts/");
    expect(stylesheet).not.toContain("url('/fonts/");
  });

  it('defines the tokens components are built from', () => {
    for (const token of ['--color-surface', '--color-accent', '--color-text', '--radius-md']) {
      expect(stylesheet).toContain(token);
    }
  });

  it('answers to an explicit theme choice as well as the system one', () => {
    expect(stylesheet).toContain("[data-theme='dark']");
    expect(stylesheet).toContain('prefers-color-scheme: dark');
  });

  it('tells the browser which theme is on, so native controls follow it', () => {
    expect(stylesheet).toContain('color-scheme: light');
    expect(stylesheet).toContain('color-scheme: dark');
  });

  it('holds the bar where it was when a dialog takes the page scrollbar away', () => {
    const locked =
      /body\[data-scroll-locked\] \.valence-navbar \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(locked).toContain('right: var(--removed-body-scroll-bar-size, 0px)');
  });

  it('does not let text be highlighted on any page, except where somebody is typing', () => {
    const body = /(?:^|\n)body \{([^}]*)\}/g;
    const rules = [...stylesheet.matchAll(body)].map((match) => match[1] ?? '').join('\n');
    const typing =
      /body :is\(input, textarea, \[contenteditable\]\) \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(rules).toContain('user-select: none');
    expect(typing).toContain('user-select: text');
  });

  it('gives glass over film the scrim palette rather than the page one', () => {
    const film = /\.valence-glass--film \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(film).toContain('--color-text: var(--color-on-scrim)');
    expect(film).toContain('--color-foreground: var(--color-on-scrim)');
    expect(film).toContain('--color-text-muted:');
  });

  it('scales the blooms by theme, a glow over black being a wash over white', () => {
    expect(stylesheet).toContain('--bloom-strength: 0.9');
    expect(stylesheet).toContain('--bloom-strength: 1');
  });

  it('draws every floating surface flat, in one colour with a hairline and a shadow', () => {
    const float = /\.valence-float \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(float).toContain('background-color: var(--color-surface-raised)');
    expect(float).toContain('var(--surface-line)');
    expect(float).toContain('var(--shadow-overlay)');
  });

  it('paints a card in two layers, a tinted shell and a face set into it', () => {
    expect(stylesheet).toContain('.valence-card-shell');
    expect(stylesheet).toContain('.valence-well');
    expect(stylesheet).toContain('.valence-card-face');
    expect(stylesheet).toContain('--card-shell:');
    expect(stylesheet).toContain('--card-face:');
  });

  it('keeps the page the same size however wide the window is', () => {
    expect(stylesheet).not.toMatch(/font-size:[^;]*vw/);
  });

  it('sets the interface lettering in its line where it sat before, capitals and all', () => {
    expect(stylesheet.match(/ascent-override: 84%/g)).toHaveLength(2);
    expect(stylesheet.match(/descent-override: 16%/g)).toHaveLength(2);
  });

  it('sets the interface and its prose in Satoshi and its display in Clash Grotesk, as the phone does', () => {
    expect(stylesheet).toMatch(/--font-sans:\s*'Satoshi'/);
    expect(stylesheet).toMatch(/--font-body:\s*'Satoshi'/);
    expect(stylesheet).toMatch(/--font-display:\s*'Clash Grotesk'/);
  });

  it('declares only fonts under the Open Font License, which Valence may give away', () => {
    const declared = new Set(
      [...stylesheet.matchAll(/@font-face \{[^}]*font-family: '([^']+)'/g)].map(
        (found) => found[1],
      ),
    );

    expect([...declared].sort()).toEqual([
      'Manrope',
      'Plus Jakarta Sans',
      'Valence Bebas',
      'Valence Caveat',
      'Valence Pacifico',
      'Valence Pixel',
      'Valence Playfair',
      'Valence Space Mono',
    ]);
  });

  it('eases a change of theme rather than photographing the page to uncover it', () => {
    expect(stylesheet).toContain(':root[data-theme-shift]');
    expect(stylesheet).not.toContain('view-transition');
  });

  it('eases the tokens themselves rather than every element that reads one', () => {
    const easing = /:root\[data-theme-shift\] \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(easing).toContain('--color-surface');
    expect(easing).toContain('--color-text');
    expect(easing).toContain('--duration-theme');
    expect(easing).not.toContain('background-color');
  });

  it('asks nothing of the elements themselves, which is what kept the change smooth', () => {
    expect(stylesheet).not.toContain(':root[data-theme-shift] *');
  });

  it('registers the colours it eases, since an unregistered property cannot interpolate', () => {
    for (const token of ['--color-surface', '--color-text', '--color-accent', '--color-border']) {
      const registered = new RegExp(`@property ${token} \\{[^}]*syntax: '<color>'`, 's');

      expect(stylesheet).toMatch(registered);
    }
  });

  it('carries none of the raised, glossy or second-tone styles the interface has moved past', () => {
    for (const gone of [
      'valence-raise',
      '--raise-',
      '--glass-popover',
      'valence-glass--popover',
      'valence-glass--opaque',
      '--valence-icon-second-tone',
      'valence-dot-fill',
    ]) {
      expect(stylesheet).not.toContain(gone);
    }
  });
});

describe('the page the rows ride up on', () => {
  it('fades its sheet in as the rows rise, clear over the hero at the top of the page', () => {
    const fill = /\.valence-sheet::before \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';
    const sheet = /\.valence-sheet \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(fill).toContain('opacity: var(--content-reach, 1)');
    expect(fill).toContain('background-color: var(--color-surface)');
    expect(fill).toContain('box-shadow: var(--shadow-sheet)');
    expect(sheet).not.toContain('background-color');
  });
});

describe('the segmented track', () => {
  it('is solid, mixed from the raised surface and the text, so the words on it keep their contrast', () => {
    expect(stylesheet).toContain(
      '--surface-track: color-mix(in oklab, var(--color-surface-raised) 94%, var(--color-text))',
    );
  });
});

describe('focus', () => {
  it('draws a quiet ring around whatever a keyboard has reached, in the text colour', () => {
    const ring = /@utility focus-ring \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(stylesheet).not.toContain('--color-ring: transparent');
    expect(stylesheet).toContain(
      '--color-ring: color-mix(in oklab, var(--color-text) 65%, transparent)',
    );
    expect(stylesheet).toContain(
      '--color-ring: color-mix(in oklab, var(--color-text) 48%, transparent)',
    );
    expect(ring).toContain('outline: 2px solid var(--color-ring)');
    expect(ring).toContain('outline-offset: 2px');
  });

  it('draws the ring inside a control that sits in a strip that would clip it', () => {
    const inset = /@utility focus-ring-inset \{([^}]*)\}/.exec(stylesheet)?.[1] ?? '';

    expect(inset).toContain('outline: 2px solid var(--color-ring)');
    expect(inset).toContain('outline-offset: -2px');
  });

  it('lets the ring through by keeping the browser outline reset beneath the utilities', () => {
    expect(stylesheet).toMatch(/@layer base \{\s*:focus,\s*:focus-visible \{\s*outline: none;/);
  });
});
