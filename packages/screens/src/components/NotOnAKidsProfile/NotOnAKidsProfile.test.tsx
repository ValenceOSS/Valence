import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NotOnAKidsProfile } from './NotOnAKidsProfile';

describe('NotOnAKidsProfile', () => {
  it('says calmly that this is not on a kids’ profile', () => {
    render(<NotOnAKidsProfile />);

    expect(screen.getByText('This isn’t on a child profile.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(NotOnAKidsProfile.displayName).toBe('NotOnAKidsProfile');
  });
});
