import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CoverWaiting } from './CoverWaiting';

describe('CoverWaiting', () => {
  it('draws the cover with a spinner under it', () => {
    render(<CoverWaiting names={['playlist:p1']} label="Top 100: UK" cover={<span>Cover</span>} />);

    expect(screen.getByText('Cover')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Top 100: UK' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CoverWaiting.displayName).toBe('CoverWaiting');
  });
});
