import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WaitChoice } from './WaitChoice';

const CHOICES = [
  { id: '360', label: 'Six hours' },
  { id: '1440', label: 'A day' },
];

/**
 * Draws the choice waiting the given number of hours.
 */
const drawn = (value: number | null | undefined, withLead = false, leadWait?: number) => {
  const onChange = vi.fn();

  const { rerender } = render(
    <WaitChoice
      label="Too slow"
      choices={CHOICES}
      value={value}
      most={129_600}
      {...(withLead ? { lead: { id: 'default', label: 'Default (a week)' } } : {})}
      {...(leadWait === undefined ? {} : { leadWait })}
      onChange={onChange}
    />,
  );

  return {
    onChange,
    menu: () => screen.getByRole('button', { name: /Too slow/ }),
    showing: (next: number | null) => {
      rerender(
        <WaitChoice
          label="Too slow"
          choices={CHOICES}
          value={next}
          most={129_600}
          onChange={onChange}
        />,
      );
    },
  };
};

describe('WaitChoice', () => {
  it('says the wait in words, or never', () => {
    expect(drawn(360).menu()).toHaveTextContent('Six hours');
  });

  it('says never for a rule that never gives up, with no field to type in', () => {
    expect(drawn(null).menu()).toHaveTextContent('Never');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows a wait none of the choices names in a field, with the menu still beside it', () => {
    drawn(2160);

    expect(screen.getByRole('textbox', { name: 'Too slow' })).toHaveValue('36');
    expect(screen.getByRole('button', { name: /Too slow/ })).toBeInTheDocument();
  });

  it('tells the wait chosen, and null for never', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(360);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /A day/ }));

    expect(onChange).toHaveBeenLastCalledWith(1440);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Never/ }));

    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('turns into a field once Custom is chosen, and keeps what is typed there', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(360);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Custom/ }));

    expect(onChange).not.toHaveBeenCalled();

    const field = screen.getByRole('textbox', { name: 'Too slow' });

    expect(field).toHaveFocus();
    expect(field).toHaveValue('6');

    await actor.clear(field);
    await actor.type(field, '36{Enter}');

    expect(onChange).toHaveBeenLastCalledWith(2160);
  });

  it('goes back to one of the waits on offer from the menu beside the field', async () => {
    const actor = userEvent.setup();
    const { onChange, menu, showing } = drawn(2160);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Six hours/ }));

    expect(onChange).toHaveBeenLastCalledWith(360);

    showing(360);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(menu()).toHaveTextContent('Six hours');
  });

  it('shows the wait in force in the field whenever it changes', async () => {
    const actor = userEvent.setup();
    const { showing } = drawn(2160);

    await actor.clear(screen.getByRole('textbox', { name: 'Too slow' }));
    await actor.keyboard('40');
    showing(2880);

    expect(screen.getByRole('textbox', { name: 'Too slow' })).toHaveValue('2');
  });

  it('applies the unit chosen to the number typed, staying a field while it is chosen', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(360);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Custom/ }));

    const field = screen.getByRole('textbox', { name: 'Too slow' });

    await actor.clear(field);
    await actor.type(field, '3');
    await actor.click(screen.getByRole('button', { name: /Unit/ }));
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Days' }));

    expect(onChange).toHaveBeenLastCalledWith(4320);
    expect(screen.getByRole('textbox', { name: 'Too slow' })).toHaveValue('3');
  });

  it('starts a wait of its own from the wait the lead choice stands for', async () => {
    const actor = userEvent.setup();
    const { menu } = drawn(undefined, true, 720);

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Custom/ }));

    expect(screen.getByRole('textbox', { name: 'Too slow' })).toHaveValue('12');
    expect(screen.getByRole('button', { name: /Unit/ })).toHaveTextContent('hours');
  });

  it('puts a lead choice first, standing for no wait of its own', async () => {
    const actor = userEvent.setup();
    const { onChange, menu } = drawn(undefined, true);

    expect(menu()).toHaveTextContent('Default (a week)');

    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Six hours/ }));
    await actor.click(menu());
    await actor.click(await screen.findByRole('menuitemradio', { name: /Default/ }));

    expect(onChange.mock.calls).toEqual([[360], [undefined]]);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WaitChoice.displayName).toBe('WaitChoice');
  });
});
