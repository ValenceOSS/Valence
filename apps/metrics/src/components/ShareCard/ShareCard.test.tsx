import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShareCard } from '@ValenceMetrics/components/ShareCard/ShareCard';

const ROWS = [
  { id: 'linux', label: 'Linux', installs: 60, share: 0.75 },
  { id: 'other', label: 'Other', installs: 20, share: 0.25 },
];

describe('ShareCard', () => {
  it('leads with the largest share and lists each answer with its share of every server', () => {
    render(<ShareCard title="Operating system" rows={ROWS} />);

    expect(screen.getByRole('heading', { name: 'Operating system' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Operating system' })).toBeInTheDocument();
    expect(screen.getAllByText('Linux')).toHaveLength(2);
    expect(screen.getAllByText('75.0%')).toHaveLength(2);
    expect(screen.getByText('25.0%')).toBeInTheDocument();
  });

  it('gives each answer its own bar where a server can give several', () => {
    render(<ShareCard title="Apps" rows={ROWS} isExclusive={false} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByText('75.0%')).toHaveLength(1);
  });

  it('says so where there is nothing to show', () => {
    render(<ShareCard title="Memory" rows={[]} />);

    expect(screen.getByText('Not enough servers to show yet.')).toBeInTheDocument();
  });

  it('carries a note beneath the list where it is given one', () => {
    render(<ShareCard title="Graphics" rows={ROWS} note="Can add up to more." />);

    expect(screen.getByText('Can add up to more.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShareCard.displayName).toBe('ShareCard');
  });
});
