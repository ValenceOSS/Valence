import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmbeddedVideo } from './EmbeddedVideo';

describe('EmbeddedVideo', () => {
  it('frames the page, named, and kept to what a player needs', () => {
    render(<EmbeddedVideo label="Northlight" src="https://example.test/live" />);

    const frame = screen.getByTitle('Northlight');

    expect(frame).toHaveAttribute('src', 'https://example.test/live');
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EmbeddedVideo.displayName).toBe('EmbeddedVideo');
  });
});
