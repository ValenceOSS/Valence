import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlayButton } from '@ValenceLabs/screens/media/PlayButton';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';

describe('PlayButton', () => {
  it('resumes a film part watched and plays one not started', () => {
    const { rerender } = render(<PlayButton film={FILMS[0]} />);
    expect(screen.getByRole('button', { name: /Resume from 1:11:00/u })).toBeInTheDocument();
    rerender(<PlayButton film={FILMS[1]} />);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
});
