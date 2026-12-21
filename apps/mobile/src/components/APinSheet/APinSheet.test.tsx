import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { say } from '@ValenceI18n/say';
import { typeOnThePad } from '@ValenceMobile/testing/typeOnThePad';
import { APinSheet } from './APinSheet';

const TITLE = say('screens.householdProfiles.pinForName', { name: 'Dan' });

const WHY = say('screens.householdProfiles.chooseYourPinFirst');

const PIN = say('screens.whoIsWatching.newPin');

const AGAIN = say('screens.whoIsWatching.typeThePinAgain');

const MISMATCH = say('screens.whoIsWatching.thosePinsDoNotMatch');

const REFUSED = 'That PIN is too easy to guess.';

const aWhile = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
  });
};

describe('APinSheet', () => {
  it('says what the PIN is for and why it is asked for', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} why={WHY} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    expect(drawn.getAllByText(TITLE).length).toBeGreaterThan(0);
    expect(drawn.getByText(WHY)).toBeTruthy();
    expect(drawn.getByText(PIN)).toBeTruthy();
  });

  it('says no more than what it is for where why is plain', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    expect(drawn.queryByText(WHY)).toBeNull();
  });

  it('draws nothing while it is put away', async () => {
    const drawn = await render(
      <APinSheet isOpen={false} title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    expect(drawn.queryByText(TITLE)).toBeNull();
  });

  it('asks for the PIN again once four digits are typed, keeping nothing yet', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={onSet} />,
    );

    await typeOnThePad('123');
    await aWhile();

    expect(drawn.getByText(PIN)).toBeTruthy();

    await typeOnThePad('4');

    expect(await drawn.findByText(AGAIN)).toBeTruthy();
    expect(onSet).not.toHaveBeenCalled();
  });

  it('says the two PINs do not match once the second differs, and asks for the first again', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={onSet} />,
    );

    await typeOnThePad('1234');
    await drawn.findByText(AGAIN);
    await typeOnThePad('1235');

    expect(await drawn.findByText(MISMATCH)).toBeTruthy();
    expect(drawn.getByText(PIN)).toBeTruthy();
    expect(onSet).not.toHaveBeenCalled();
  });

  it('keeps the PIN and puts itself away once it is kept', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const onClose = jest.fn();
    const drawn = await render(<APinSheet isOpen title={TITLE} onClose={onClose} onSet={onSet} />);

    await typeOnThePad('2468');
    await drawn.findByText(AGAIN);
    await typeOnThePad('2468');

    await waitFor(() => {
      expect(onSet).toHaveBeenCalledWith('2468');
    });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('says why the PIN was refused, and stays up to try again', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={onClose} onSet={() => Promise.resolve(REFUSED)} />,
    );

    await typeOnThePad('1111');
    await drawn.findByText(AGAIN);
    await typeOnThePad('1111');

    expect(await drawn.findByText(REFUSED)).toBeTruthy();
    expect(drawn.getByText(PIN)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('forgets what was typed when it is put away', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={onClose} onSet={jest.fn()} />,
    );

    await typeOnThePad('1234');
    await drawn.findByText(AGAIN);

    const [close] = drawn.getAllByRole('button', {
      name: say('common.close'),
      includeHiddenElements: true,
    });

    if (close === undefined) {
      throw new Error('There is no way to put it away.');
    }

    await userEvent.press(close);

    expect(onClose).toHaveBeenCalled();
    expect(drawn.getByText(PIN)).toBeTruthy();
    expect(drawn.queryByText(AGAIN)).toBeNull();
  });

  it('puts itself away once only where it is closed while a kept PIN is showing', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={onClose} onSet={() => Promise.resolve(null)} />,
    );

    await typeOnThePad('2468');
    await drawn.findByText(AGAIN);
    await typeOnThePad('2468');
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 250);
      });
    });

    const [close] = drawn.getAllByRole('button', {
      name: say('common.close'),
      includeHiddenElements: true,
    });

    if (close === undefined) {
      throw new Error('There is no way to put it away.');
    }

    await userEvent.press(close);
    await aWhile();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores an answer that comes after it was put away', async () => {
    let answer: (refused: string | null) => void = () => undefined;
    const onSet = jest.fn(
      () =>
        new Promise<string | null>((resolve) => {
          answer = resolve;
        }),
    );
    const onClose = jest.fn();
    const drawn = await render(<APinSheet isOpen title={TITLE} onClose={onClose} onSet={onSet} />);

    await typeOnThePad('2468');
    await drawn.findByText(AGAIN);
    await typeOnThePad('2468');
    await waitFor(() => {
      expect(onSet).toHaveBeenCalled();
    });

    await drawn.rerender(
      <APinSheet isOpen={false} title={TITLE} onClose={onClose} onSet={onSet} />,
    );
    await act(async () => {
      answer(REFUSED);
      await Promise.resolve();
    });
    await drawn.rerender(<APinSheet isOpen title={TITLE} onClose={onClose} onSet={onSet} />);
    await aWhile();

    expect(drawn.queryByText(REFUSED)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('starts afresh each time it is opened again', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    await typeOnThePad('1234');
    await drawn.findByText(AGAIN);
    await drawn.rerender(
      <APinSheet isOpen={false} title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );
    await drawn.rerender(<APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />);

    expect(drawn.getByText(PIN)).toBeTruthy();
    expect(drawn.queryByText(AGAIN)).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinSheet.displayName).toBe('APinSheet');
  });
});
