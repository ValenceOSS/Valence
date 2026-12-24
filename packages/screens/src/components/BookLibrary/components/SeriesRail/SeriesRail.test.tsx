import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aBookInSeries } from '@ValenceClient/testing/aBookInSeries';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { SeriesRail } from './SeriesRail';

const RED_RISING = {
  name: 'Red Rising',
  books: [
    aBookInSeries('Red Rising', { name: 'Red Rising', position: 1 }, 2014, ['Pierce Brown']),
    aBookInSeries('Golden Son', { name: 'Red Rising', position: 2 }, 2015, ['Pierce Brown']),
  ],
};

describe('SeriesRail', () => {
  it('names each series, who wrote it and how many books it holds', () => {
    renderInAnAddress(<SeriesRail series={[RED_RISING]} onOpen={vi.fn()} />);

    expect(screen.getByText('Red Rising')).toBeInTheDocument();
    expect(screen.getByText('Pierce Brown')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 books' })).toHaveTextContent('2');
  });

  it('says nothing where there are no series', () => {
    renderInAnAddress(<SeriesRail series={[]} onOpen={vi.fn()} />);

    expect(screen.queryByText('Series')).not.toBeInTheDocument();
  });

  it('opens the series chosen', async () => {
    const onOpen = vi.fn();

    renderInAnAddress(<SeriesRail series={[RED_RISING]} onOpen={onOpen} />);

    await userEvent.click(screen.getByRole('button', { name: /Red Rising/ }));

    expect(onOpen).toHaveBeenCalledWith(RED_RISING);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SeriesRail.displayName).toBe('SeriesRail');
  });
});
