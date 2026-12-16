import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { say } from '@ValenceI18n/say';
import { APinSheet } from './APinSheet';

const TITLE = say('screens.householdProfiles.pinForName', { name: 'Dan' });

const WHY = say('screens.householdProfiles.chooseYourPinFirst');

const PIN = say('screens.whoIsWatching.newPin');

const AGAIN = say('screens.whoIsWatching.typeThePinAgain');

const SAVE = say('common.save');

const MISMATCH = say('screens.whoIsWatching.thosePinsDoNotMatch');

describe('APinSheet', () => {
  it('says what the PIN is for and why it is asked for', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} why={WHY} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    expect(drawn.getByText(TITLE)).toBeTruthy();
    expect(drawn.getByText(WHY)).toBeTruthy();
    expect(drawn.getByLabelText(PIN)).toBeTruthy();
    expect(drawn.getByLabelText(AGAIN)).toBeTruthy();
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

  it('keeps only the digits typed, no more than eight', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '1a2b3c4d5-6 7 8 9');

    expect(drawn.getByLabelText(PIN)).toHaveDisplayValue('12345678');
  });

  it('saves nothing until a PIN of four digits or more is typed twice the same', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    expect(drawn.getByRole('button', { name: SAVE })).toBeDisabled();

    await fireEvent.changeText(drawn.getByLabelText(PIN), '123');
    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '123');

    expect(drawn.getByRole('button', { name: SAVE })).toBeDisabled();

    await fireEvent.changeText(drawn.getByLabelText(PIN), '1234');
    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '1234');

    expect(drawn.getByRole('button', { name: SAVE })).toBeEnabled();
  });

  it('says the two PINs do not match once the second differs', async () => {
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={jest.fn()} />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '1234');

    expect(drawn.queryByText(MISMATCH)).toBeNull();

    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '1235');

    expect(drawn.getByText(MISMATCH)).toBeTruthy();
    expect(drawn.getByRole('button', { name: SAVE })).toBeDisabled();
  });

  it('keeps the PIN and puts itself away once it is kept', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const onClose = jest.fn();
    const drawn = await render(<APinSheet isOpen title={TITLE} onClose={onClose} onSet={onSet} />);

    await fireEvent.changeText(drawn.getByLabelText(PIN), '2468');
    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '2468');
    await userEvent.press(drawn.getByRole('button', { name: SAVE }));

    expect(onSet).toHaveBeenCalledWith('2468');
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(drawn.getByLabelText(PIN)).toHaveDisplayValue('');
    expect(drawn.getByLabelText(AGAIN)).toHaveDisplayValue('');
  });

  it('keeps the PIN when the key that means done is pressed', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={onSet} />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '2468');
    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '2468');
    await fireEvent(drawn.getByLabelText(AGAIN), 'submitEditing');

    expect(onSet).toHaveBeenCalledWith('2468');
  });

  it('keeps nothing when the key that means done is pressed too soon', async () => {
    const onSet = jest.fn(() => Promise.resolve(null));
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={jest.fn()} onSet={onSet} />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '2468');
    await fireEvent(drawn.getByLabelText(PIN), 'submitEditing');

    expect(onSet).not.toHaveBeenCalled();
  });

  it('says why the PIN was refused, and stays up to try again', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <APinSheet
        isOpen
        title={TITLE}
        onClose={onClose}
        onSet={() => Promise.resolve('That PIN is too easy to guess.')}
      />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '1111');
    await fireEvent.changeText(drawn.getByLabelText(AGAIN), '1111');
    await userEvent.press(drawn.getByRole('button', { name: SAVE }));

    expect(await drawn.findByText('That PIN is too easy to guess.')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    expect(drawn.getByLabelText(PIN)).toHaveDisplayValue('1111');
    expect(drawn.getByRole('button', { name: SAVE })).toBeEnabled();
  });

  it('forgets what was typed when it is put away', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <APinSheet isOpen title={TITLE} onClose={onClose} onSet={jest.fn()} />,
    );

    await fireEvent.changeText(drawn.getByLabelText(PIN), '1234');

    const [close] = drawn.getAllByRole('button', {
      name: say('common.close'),
      includeHiddenElements: true,
    });

    if (close === undefined) {
      throw new Error('There is no way to put it away.');
    }

    await userEvent.press(close);

    expect(onClose).toHaveBeenCalled();
    expect(drawn.getByLabelText(PIN)).toHaveDisplayValue('');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinSheet.displayName).toBe('APinSheet');
  });
});
