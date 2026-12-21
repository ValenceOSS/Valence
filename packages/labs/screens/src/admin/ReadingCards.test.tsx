import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReadingCards } from '@ValenceLabs/screens/admin/ReadingCards';
import { ADMIN } from '@ValenceLabs/screens/testing/ADMIN';

describe('ReadingCards', () => {
  it('shows each reading with a button saying what it means', () => {
    render(<ReadingCards readings={ADMIN.readings} />);
    expect(screen.getByText('34%')).toBeInTheDocument();
    expect(screen.getByText('131 KB/s')).toBeInTheDocument();
    expect(screen.getByText('0 B/s streaming to viewers')).toBeInTheDocument();
    for (const about of ['CPU', 'memory', 'graphics', 'storage', 'network']) {
      expect(screen.getByRole('button', { name: `About ${about}` })).toBeInTheDocument();
    }
  });
});
