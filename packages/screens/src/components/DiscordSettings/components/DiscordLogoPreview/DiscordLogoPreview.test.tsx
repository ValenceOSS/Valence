import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiscordLogoPreview } from './DiscordLogoPreview';

describe('DiscordLogoPreview', () => {
  it('draws a logo named by its Rich Presence key from its own copy of the asset', () => {
    const { container } = render(<DiscordLogoPreview logo="valence-desktop-dark" />);

    expect(container.querySelector('img')?.getAttribute('src')).toContain('valence-desktop-dark');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DiscordLogoPreview.displayName).toBe('DiscordLogoPreview');
  });
});
