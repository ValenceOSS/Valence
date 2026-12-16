import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AllowanceChoice } from './AllowanceChoice';

const draw = (value: number | null = 60) => {
  const onChange = vi.fn();

  render(<AllowanceChoice label="Weekdays" value={value} onChange={onChange} />);

  return { onChange, actor: userEvent.setup() };
};

describe('AllowanceChoice', () => {
  it('offers no limit, the usual lengths and one of your own', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Weekdays' }));

    expect(
      (await screen.findAllByRole('menuitemradio')).map((option) => option.textContent),
    ).toEqual(['No limit', '30 min', '1 h', '1 h 30 min', '2 h', '3 h', '4 h', 'Custom']);
  });

  it('turns into hours and minutes of your own, starting from the allowance now', async () => {
    const { actor } = draw(60);

    await actor.click(screen.getByRole('button', { name: 'Weekdays' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Custom' }));

    const hours = await screen.findByRole('textbox', { name: 'Weekdays, hours' });

    expect(hours).toHaveFocus();
    expect(hours).toHaveValue('1');
    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveValue('0');
  });

  it('starts from an hour where there was no limit, and keeps that hour at once', async () => {
    const { actor, onChange } = draw(null);

    await actor.click(screen.getByRole('button', { name: 'Weekdays' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Custom' }));

    expect(await screen.findByRole('textbox', { name: 'Weekdays, hours' })).toHaveValue('1');
    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveValue('0');
    expect(onChange).toHaveBeenCalledWith(60);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps nothing more where Custom is chosen over an allowance already kept', async () => {
    const { actor, onChange } = draw(60);

    await actor.click(screen.getByRole('button', { name: 'Weekdays' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: 'Custom' }));

    await screen.findByRole('textbox', { name: 'Weekdays, hours' });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes you to the hours or the minutes from their words, not only their numbers', async () => {
    const { actor } = draw(45);

    await actor.click(screen.getByText('min'));

    expect(screen.getByRole('textbox', { name: 'Weekdays, minutes' })).toHaveFocus();

    await actor.click(screen.getByText('h'));

    expect(screen.getByRole('textbox', { name: 'Weekdays, hours' })).toHaveFocus();
  });

  it('keeps an allowance of your own once Enter is pressed', async () => {
    const { actor, onChange } = draw(45);

    const minutes = screen.getByRole('textbox', { name: 'Weekdays, minutes' });

    await actor.clear(minutes);
    await actor.type(minutes, '50{Enter}');

    expect(onChange).toHaveBeenCalledWith(50);
  });

  it('keeps an allowance of your own once a field is left', async () => {
    const { actor, onChange } = draw(45);

    await actor.clear(screen.getByRole('textbox', { name: 'Weekdays, hours' }));
    await actor.type(screen.getByRole('textbox', { name: 'Weekdays, hours' }), '2');
    await actor.tab();

    expect(onChange).toHaveBeenCalledWith(165);
  });

  it('keeps nothing shorter than 5 minutes or longer than a day, and says why', async () => {
    const { actor, onChange } = draw(45);

    const minutes = screen.getByRole('textbox', { name: 'Weekdays, minutes' });

    await actor.clear(minutes);
    await actor.type(minutes, '3{Enter}');

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('An allowance runs from 5 min to 24 h.');

    await actor.clear(screen.getByRole('textbox', { name: 'Weekdays, hours' }));
    await actor.type(screen.getByRole('textbox', { name: 'Weekdays, hours' }), '25{Enter}');

    expect(onChange).not.toHaveBeenCalled();
  });

  it('goes back to one of the usual lengths from the menu beside the fields', async () => {
    const { actor, onChange } = draw(45);

    await actor.click(screen.getByRole('button', { name: 'Weekdays' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: '2 h' }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(120);
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AllowanceChoice.displayName).toBe('AllowanceChoice');
  });
});
