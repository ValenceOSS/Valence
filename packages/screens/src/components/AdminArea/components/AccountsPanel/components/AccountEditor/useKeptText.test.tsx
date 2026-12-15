import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TextField } from '@ValenceUI/TextField';
import { useKeptText } from './useKeptText';

const keep = vi.fn<(value: string) => Promise<boolean>>();

/**
 * A field kept by the hook, as an account's page holds one.
 *
 * @param saved - What the account holds now.
 * @param accepts - Whether a value may be sent at all.
 */
const Field = ({ saved, accepts }: { saved: string; accepts?: (value: string) => boolean }) => {
  const kept = useKeptText(saved, keep, accepts);

  return <TextField label="Name" {...kept} />;
};

/**
 * The field the hook keeps.
 *
 * @returns The field.
 */
const theField = () => screen.getByRole('textbox', { name: 'Name' });

beforeEach(() => {
  keep.mockReset().mockResolvedValue(true);
});

describe('useKeptText', () => {
  it('shows what the account holds', () => {
    render(<Field saved="Dan" />);

    expect(theField()).toHaveValue('Dan');
  });

  it('keeps a new value when the field is left, and not with each letter typed', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');

    expect(keep).not.toHaveBeenCalled();

    await user.tab();

    expect(keep).toHaveBeenCalledOnce();
    expect(keep).toHaveBeenCalledWith('Marques');
  });

  it('keeps a new value when Enter is pressed, leaving the field', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques{Enter}');

    expect(keep).toHaveBeenCalledOnce();
    expect(keep).toHaveBeenCalledWith('Marques');
    expect(theField()).not.toHaveFocus();
  });

  it('keeps a value without the spaces around it', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), '  Marques  {Enter}');

    expect(keep).toHaveBeenCalledWith('Marques');
  });

  it('sends nothing where the field is left without anything typed', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.click(theField());
    await user.tab();

    expect(keep).not.toHaveBeenCalled();
  });

  it('sends nothing where the same value is typed again, and tidies the spaces away', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), ' Dan ');
    await user.tab();

    expect(keep).not.toHaveBeenCalled();
    expect(theField()).toHaveValue('Dan');
  });

  it('puts the value back when Escape is pressed, and keeps nothing after it', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques{Escape}');

    expect(theField()).toHaveValue('Dan');

    await user.tab();

    expect(keep).not.toHaveBeenCalled();
  });

  it('goes on showing what was kept until the account is read again', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');
    await user.tab();

    await waitFor(() => {
      expect(keep).toHaveBeenCalledOnce();
    });

    rerender(<Field saved="Dan" />);

    expect(theField()).toHaveValue('Marques');

    rerender(<Field saved="Marques" />);

    expect(theField()).toHaveValue('Marques');
  });

  it('shows what the account holds once it is read again with something else', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');
    await user.tab();

    await waitFor(() => {
      expect(keep).toHaveBeenCalledOnce();
    });

    rerender(<Field saved="marques" />);

    await waitFor(() => {
      expect(theField()).toHaveValue('marques');
    });
  });

  it('sends nothing where what was kept is typed again before the account is read again', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques{Enter}');

    await waitFor(() => {
      expect(keep).toHaveBeenCalledOnce();
    });

    await user.clear(theField());
    await user.type(theField(), 'Marques{Enter}');

    expect(keep).toHaveBeenCalledOnce();
  });

  it('puts back what was kept rather than what the account held when Escape is pressed', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques{Enter}');

    await waitFor(() => {
      expect(keep).toHaveBeenCalledOnce();
    });

    await user.clear(theField());
    await user.type(theField(), 'Sam{Escape}');

    expect(theField()).toHaveValue('Marques');
  });

  it('leaves what the server would not keep typed, so it can be put right', async () => {
    keep.mockResolvedValue(false);

    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');
    await user.tab();

    await waitFor(() => {
      expect(keep).toHaveBeenCalledOnce();
    });
    expect(theField()).toHaveValue('Marques');

    await user.click(theField());
    await user.tab();

    expect(keep).toHaveBeenCalledTimes(2);
  });

  it('sends nothing it does not accept, and leaves it typed', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" accepts={(value) => value !== ''} />);

    await user.clear(theField());
    await user.tab();

    expect(keep).not.toHaveBeenCalled();
    expect(theField()).toHaveValue('');
  });

  it('judges what it accepts without the spaces around it', async () => {
    const user = userEvent.setup();
    const accepts = vi.fn((value: string) => value !== '');

    render(<Field saved="Dan" accepts={accepts} />);

    await user.clear(theField());
    await user.type(theField(), '   ');
    await user.tab();

    expect(accepts).toHaveBeenCalledWith('');
    expect(keep).not.toHaveBeenCalled();
  });

  it('sends what it accepts', async () => {
    const user = userEvent.setup();

    render(<Field saved="Dan" accepts={(value) => value !== ''} />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');
    await user.tab();

    expect(keep).toHaveBeenCalledWith('Marques');
  });
  it('leaves what is typed while a value is on its way typed', async () => {
    let answer: (kept: boolean) => void = () => {};

    keep.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
    );
    const user = userEvent.setup();

    render(<Field saved="Dan" />);

    await user.clear(theField());
    await user.type(theField(), 'Marques');
    await user.tab();
    await user.type(theField(), ' B');

    answer(true);

    await waitFor(() => {
      expect(theField()).toHaveValue('Marques B');
    });
  });
});
