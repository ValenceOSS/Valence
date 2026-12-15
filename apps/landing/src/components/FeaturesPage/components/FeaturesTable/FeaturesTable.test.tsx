import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FEATURE_GROUPS } from '@ValenceLanding/content/features/FEATURE_GROUPS';
import { FeaturesTable } from './FeaturesTable';

describe('FeaturesTable', () => {
  it('heads the table with the three columns', () => {
    render(<FeaturesTable />);

    const headers = screen.getAllByRole('columnheader');

    expect(headers).toHaveLength(3);
    expect(headers[0]).toHaveTextContent('Feature');
    expect(headers[1]).toHaveTextContent('Description');
    expect(headers[2]).toHaveTextContent('Enabled by default');
  });

  it('opens only the first area to begin with and toggles an area when its heading is pressed', () => {
    render(<FeaturesTable />);

    const toggles = screen.getAllByRole('button', { expanded: false });
    const opened = screen.getAllByRole('button', { expanded: true });

    expect(opened).toHaveLength(1);
    expect(toggles).toHaveLength(FEATURE_GROUPS.length - 1);

    const [first] = opened;

    if (first !== undefined) {
      fireEvent.click(first);
    }

    expect(screen.queryAllByRole('button', { expanded: true })).toHaveLength(0);
  });

  it('shows each area with its feature count', () => {
    render(<FeaturesTable />);

    for (const group of FEATURE_GROUPS) {
      expect(
        screen.getByRole('button', {
          name: new RegExp(`^${group.title}\\s*${group.features.length.toString()}$`, 'u'),
        }),
      ).toBeInTheDocument();
    }
  });

  it('says what a feature does, that it is off and where to turn it on', () => {
    render(<FeaturesTable />);

    const row = screen.getByRole('row', { name: /Pre-transcoding/u, hidden: true });

    expect(within(row).getByText(/copies of each film ahead of time/u)).toBeInTheDocument();
    expect(within(row).getByText('No')).toBeInTheDocument();
    expect(within(row).getByText('Admin, Encoding')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeaturesTable.displayName).toBe('FeaturesTable');
  });
});
