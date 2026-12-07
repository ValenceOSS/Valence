import { render, userEvent } from '@testing-library/react-native';
import { TheNotice } from './TheNotice';

describe('TheNotice', () => {
  it('says what the server said, and goes when dismissed', async () => {
    const onDismiss = jest.fn();
    const drawn = await render(
      <TheNotice says="The server is restarting." onDismiss={onDismiss} />,
    );

    expect(drawn.getByText('The server is restarting.')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button'));

    expect(onDismiss).toHaveBeenCalled();
  });

  it('offers something to do about it, beside the dismissal', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <TheNotice
        says="Intro skipped"
        onDismiss={jest.fn()}
        action={{ label: 'Watch the intro', onPress }}
      />,
    );

    await userEvent.press(drawn.getByLabelText('Watch the intro'));

    expect(onPress).toHaveBeenCalled();
    expect(drawn.getByLabelText('Dismiss')).toBeTruthy();
  });

  it("draws an announcement's formatting, and leaves the server's own words as they are", async () => {
    const formatted = await render(
      <TheNotice says="Back **soon**" isFormatted onDismiss={jest.fn()} />,
    );

    expect(formatted.getByText('soon')).toHaveStyle({ fontFamily: 'PlusJakartaSans-Bold' });

    const plain = await render(<TheNotice says="Back **soon**" onDismiss={jest.fn()} />);

    expect(plain.getByText('Back **soon**')).toBeTruthy();
  });
});
