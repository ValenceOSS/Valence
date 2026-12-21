import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadCard } from '@ValenceLabs/screens/admin/LoadCard';
import { ADMIN } from '@ValenceLabs/screens/testing/ADMIN';

describe('LoadCard', () => {
  it('shows the load figures over the chosen range', () => {
    render(<LoadCard load={ADMIN.load} />);
    expect(screen.getByText('Peak, Sat 21:40')).toBeInTheDocument();
    expect(screen.getByText('Most streams at once')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Range' })).toHaveTextContent('Last 7 days');
  });
});
