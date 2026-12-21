import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiskCard } from '@ValenceLabs/screens/admin/DiskCard';
import { ADMIN } from '@ValenceLabs/screens/testing/ADMIN';

describe('DiskCard', () => {
  it('shows what is free and what fills the rest', () => {
    render(<DiskCard disk={ADMIN.disk} />);
    expect(screen.getAllByText('1.9 TB')).not.toHaveLength(0);
    expect(screen.getByText('free of 7.8 TB')).toBeInTheDocument();
    expect(screen.getByText('Films')).toBeInTheDocument();
  });
});
