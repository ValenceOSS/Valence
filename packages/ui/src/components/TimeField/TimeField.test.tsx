import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TimeField } from './TimeField';

const draw = (hourCycle: 'h12' | 'h23', value = 20 * 60, error?: string) => {
  const onChange = vi.fn();

  render(
    <TimeField
      label="Bedtime starts"
      value={value}
      onChange={onChange}
      hourCycle={hourCycle}
      {...(error === undefined ? {} : { error })}
    />,
  );

  return { onChange, actor: userEvent.setup() };
};

describe('TimeField', () => {
  it('shows a time in 24 hours where the device tells it so', () => {
    draw('h23', 7 * 60 + 5);

    expect(screen.getByRole('textbox', { name: 'Bedtime starts, hours' })).toHaveValue('07');
    expect(screen.getByRole('textbox', { name: 'Bedtime starts, minutes' })).toHaveValue('05');
    expect(
      screen.queryByRole('button', { name: 'Bedtime starts, AM or PM' }),
    ).not.toBeInTheDocument();
  });

  it('shows a time in 12 hours with AM or PM where the device tells it so', () => {
    draw('h12', 20 * 60);

    expect(screen.getByRole('textbox', { name: 'Bedtime starts, hours' })).toHaveValue('8');
    expect(screen.getByRole('button', { name: 'Bedtime starts, AM or PM' })).toHaveTextContent(
      /pm/iu,
    );
  });

  it('keeps a time typed in place', async () => {
    const { actor, onChange } = draw('h23');

    const hours = screen.getByRole('textbox', { name: 'Bedtime starts, hours' });

    await actor.clear(hours);
    await actor.type(hours, '21{Enter}');

    expect(onChange).toHaveBeenCalledWith(21 * 60);
  });

  it('swaps AM and PM by pressing them', async () => {
    const { actor, onChange } = draw('h12', 20 * 60);

    await actor.click(screen.getByRole('button', { name: 'Bedtime starts, AM or PM' }));

    expect(onChange).toHaveBeenCalledWith(8 * 60);
  });

  it('picks a time from the menu at the end', async () => {
    const { actor, onChange } = draw('h23');

    await actor.click(screen.getByRole('button', { name: 'Bedtime starts' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: '21:30' }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(21 * 60 + 30);
    });
  });

  it('keeps nothing that is not a time, saying so once it is left, not while it is typed', async () => {
    const { actor, onChange } = draw('h23');

    const hours = screen.getByRole('textbox', { name: 'Bedtime starts, hours' });

    await actor.clear(hours);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await actor.type(hours, '25{Enter}');

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('That isn’t a time.');
  });

  it('says why the time cannot stand where it is told', () => {
    draw('h23', 20 * 60, 'Bedtime can’t start and end at the same time.');

    expect(screen.getByRole('alert')).toHaveTextContent('Bedtime can’t start and end');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TimeField.displayName).toBe('TimeField');
  });
});
