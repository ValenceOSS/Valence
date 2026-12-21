import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminScreen } from '@ValenceLabs/screens/admin/AdminScreen';
import { ADMIN } from '@ValenceLabs/screens/testing/ADMIN';

describe('AdminScreen', () => {
  it('draws the admin area with its search, its places and its cards', () => {
    render(<AdminScreen {...ADMIN} />);
    expect(screen.getByLabelText('Search the admin area')).toBeInTheDocument();
    expect(screen.getByText('Home server')).toBeInTheDocument();
    expect(screen.getByText('2 streaming')).toBeInTheDocument();
    expect(screen.getByText('Scanning Films')).toBeInTheDocument();
    expect(screen.getByText('Valence 1.2.3')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.getByText('2,481')).toBeInTheDocument();
    expect(screen.getByText('Recent activity')).toBeInTheDocument();
  });
});
