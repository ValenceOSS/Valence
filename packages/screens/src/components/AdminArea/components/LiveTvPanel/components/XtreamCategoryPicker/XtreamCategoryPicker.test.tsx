import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { XtreamCategoryPicker } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoryPicker/XtreamCategoryPicker';

const CATEGORIES = [
  { id: '1', name: 'UK | News', channelCount: 10, isAdult: false },
  { id: '2', name: 'UK | Sport', channelCount: 12, isAdult: false },
  { id: '3', name: 'US | Sport', channelCount: 5, isAdult: false },
];

const drawn = (chosen: ReadonlySet<string>) => {
  const onChange = vi.fn();

  render(<XtreamCategoryPicker categories={CATEGORIES} chosen={chosen} onChange={onChange} />);

  return { onChange };
};

describe('XtreamCategoryPicker', () => {
  it('lists each category with how many channels it holds, and adds up the ticked ones', () => {
    drawn(new Set(['2', '3']));

    expect(screen.getByRole('checkbox', { name: /UK \| Sport/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /UK \| News/ })).not.toBeChecked();
    expect(screen.getByText('12 channels')).toBeInTheDocument();
    expect(screen.getByText('17 channels from 2 categories')).toBeInTheDocument();
  });

  it('ticks and clears one category', async () => {
    const { onChange } = drawn(new Set(['2']));

    await userEvent.click(screen.getByRole('checkbox', { name: /UK \| News/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /UK \| Sport/ }));

    expect(onChange).toHaveBeenNthCalledWith(1, new Set(['2', '1']));
    expect(onChange).toHaveBeenNthCalledWith(2, new Set());
  });

  it('ticks every category the search shows, and only those', async () => {
    const { onChange } = drawn(new Set(['1']));

    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a category' }), 'sport', {
      delay: null,
    });

    expect(screen.queryByRole('checkbox', { name: /UK \| News/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Every category shown' }));

    expect(onChange).toHaveBeenCalledWith(new Set(['1', '2', '3']));
  });

  it('says when the search matches nothing', async () => {
    drawn(new Set());

    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a category' }), 'films', {
      delay: null,
    });

    expect(screen.getByText('No category matches that.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Every category shown' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('says which categories hold channels for adults', () => {
    render(
      <XtreamCategoryPicker
        categories={[{ id: '9', name: 'UK | Adult', channelCount: 4, isAdult: true }]}
        chosen={new Set()}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('4 channels · for adults')).toBeInTheDocument();
  });
});
