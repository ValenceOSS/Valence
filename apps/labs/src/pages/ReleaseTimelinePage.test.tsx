import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReleaseTimelinePage } from './ReleaseTimelinePage';

describe('ReleaseTimelinePage', () => {
  it('draws its sections', () => {
    render(<ReleaseTimelinePage />);
    expect(screen.getAllByRole('region', { name: 'Releases' })).toHaveLength(2);
  });

  it('says which show was opened', () => {
    render(<ReleaseTimelinePage />);
    fireEvent.click(screen.getByRole('button', { name: /^Arrival, Film/ }));
    expect(screen.getByText('Opened Arrival')).toBeInTheDocument();
  });

  it('says why when nothing comes out', () => {
    render(<ReleaseTimelinePage />);
    expect(screen.getByText('No releases on these dates')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ReleaseTimelinePage.displayName).toBe('ReleaseTimelinePage');
  });
});
