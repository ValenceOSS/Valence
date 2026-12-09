import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WaitChoice } from './WaitChoice';

const CHOICES = [
  { id: '6', label: 'Six hours' },
  { id: '24', label: 'A day' },
];

/**
 * Draws the choice waiting the given number of hours.
 */
const drawn = (value: number | null | undefined, withLead = false) => {
  const onChange = vi.fn();

  render(
    <WaitChoice
      label="Too slow"
      choices={CHOICES}
      value={value}
      unit="hours"
      most={2160}
      {...(withLead ? { lead: { id: 'default', label: 'Default (a week)' } } : {})}
      onChange={onChange}
    />,
  );

  return { onChange, menu: screen.getByRole('button', { name: /Too slow/ }) };
};

describe('WaitChoice', () => {
  it('shows the wait chosen, or never', () => {
    expect(drawn(6).menu).toHaveTextContent('Six hours');
  });

  it('shows never for a rule that never gives up, with no field to type in', () => {
    expect(drawn(null).menu).toHaveTextContent('Never');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows a wait none of the choices names as one of somebody’s own, in a field beside it', () => {
    expect(drawn(36).menu).toHaveTextContent('Custom');
    expect(screen.getByRole('textbox', { name: 'Too slow' })).toHaveValue('36');
  });

  it('tells the wait chosen, and null for never', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(6);

    await actor.click(menu);
    await actor.click(await screen.findByRole('menuitemradio', { name: /A day/ }));

    expect(onChange).toHaveBeenLastCalledWith(24);

    await actor.click(menu);
    await actor.click(await screen.findByRole('menuitemradio', { name: /Never/ }));

    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('starts a wait of somebody’s own from the wait now, and keeps it once it is typed', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(6);

    await actor.click(menu);
    await actor.click(await screen.findByRole('menuitemradio', { name: /Custom/ }));

    expect(onChange).not.toHaveBeenCalled();

    const field = screen.getByRole('textbox', { name: 'Too slow' });

    expect(field).toHaveValue('6');

    await actor.clear(field);
    await actor.type(field, '36{Enter}');

    expect(onChange).toHaveBeenLastCalledWith(36);
  });

  it('puts a lead choice first, standing for no wait of its own', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(undefined, true);

    expect(menu).toHaveTextContent('Default (a week)');

    await actor.click(menu);
    await actor.click(await screen.findByRole('menuitemradio', { name: /Six hours/ }));
    await actor.click(menu);
    await actor.click(await screen.findByRole('menuitemradio', { name: /Default/ }));

    expect(onChange.mock.calls).toEqual([[6], [undefined]]);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WaitChoice.displayName).toBe('WaitChoice');
  });
});
