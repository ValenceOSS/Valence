import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aBookInSeries } from '@ValenceClient/testing/aBookInSeries';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { SeriesGrid } from './SeriesGrid';

const RED_RISING = {
  name: 'Red Rising',
  books: [
    aBookInSeries('Red Rising', { name: 'Red Rising', position: 1 }, 2014, ['Pierce Brown']),
    aBookInSeries('Golden Son', { name: 'Red Rising', position: 2 }, 2015, ['Pierce Brown']),
  ],
};

describe('SeriesGrid', () => {
  it('names each series, who wrote it and how many books it holds', () => {
    renderInAnAddress(<SeriesGrid series={[RED_RISING]} label="Every series" onOpen={vi.fn()} />);

    expect(screen.getByText('Red Rising')).toBeInTheDocument();
    expect(screen.getByText('Pierce Brown')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 books' })).toHaveTextContent('2');
  });

  it('opens the series chosen', async () => {
    const onOpen = vi.fn();

    renderInAnAddress(<SeriesGrid series={[RED_RISING]} label="Every series" onOpen={onOpen} />);

    await userEvent.click(screen.getByRole('button', { name: /Red Rising/ }));

    expect(onOpen).toHaveBeenCalledWith(RED_RISING);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SeriesGrid.displayName).toBe('SeriesGrid');
  });
});
