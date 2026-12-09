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
  it('says the wait in words, whichever it is', () => {
    expect(drawn(6).menu).toHaveTextContent('Six hours');
  });

  it('says never for a rule that never gives up', () => {
    expect(drawn(null).menu).toHaveTextContent('Never');
  });

  it('says a wait of somebody’s own as a number in its unit', () => {
    expect(drawn(36).menu).toHaveTextContent('36 hours');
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

  it('takes a wait of somebody’s own typed at the foot of the menu, keeping the keys typed', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(6);

    await actor.click(menu);
    await actor.click(await screen.findByRole('textbox', { name: 'Too slow' }));
    await actor.keyboard('36');

    const field = screen.getByRole('textbox', { name: 'Too slow' });

    expect(field).toHaveValue('36');
    expect(field).toHaveFocus();

    await actor.keyboard('{Enter}');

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
