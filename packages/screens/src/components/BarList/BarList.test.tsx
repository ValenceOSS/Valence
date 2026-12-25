import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BarList } from './BarList';

const items = [
  { id: 'a', label: 'Alex', value: 10, detail: '4 hours' },
  { id: 'b', label: 'Sam', value: 5 },
];

describe('BarList', () => {
  it('names each row with its figure and a bar against the biggest', () => {
    render(
      <BarList
        items={items}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
      />,
    );

    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByText('4 hours')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Sam' })).toHaveAttribute('aria-valuemax', '10');
  });

  it('says so when there is nothing to rank', () => {
    render(
      <BarList
        items={[]}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
      />,
    );

    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('writes the figure its own way where asked', () => {
    render(
      <BarList
        items={items}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
        figureOf={(item) => `${item.value.toString()} plays`}
      />,
    );

    expect(screen.getByText('10 plays')).toBeInTheDocument();
  });

  it('tells which row was pressed and marks the chosen ones', async () => {
    const onChoose = vi.fn();

    render(
      <BarList
        items={items}
        label="Most active"
        heading="Profile"
        valueHeading="Plays"
        emptyMessage="None"
        chosen={new Set(['b'])}
        onChoose={onChoose}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Alex/u }));

    expect(onChoose).toHaveBeenCalledWith('a');
    expect(screen.getByRole('button', { name: /Sam/u })).toHaveAttribute('aria-pressed', 'true');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BarList.displayName).toBe('BarList');
  });
});
