import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filmOf } from './filmOf';

const film = filmOf('interstellar');
import { StillTile } from './StillTile';

describe('StillTile', () => {
  it('links to the title', () => {
    render(<StillTile film={film} />);
    expect(screen.getByRole('link', { name: /Interstellar/u })).toHaveAttribute(
      'href',
      '#/screen-title',
    );
  });
});
