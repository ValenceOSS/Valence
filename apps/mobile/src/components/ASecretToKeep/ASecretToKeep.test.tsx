import { render, userEvent, waitFor } from '@testing-library/react-native';
import { setStringAsync } from 'expo-clipboard';
import { ASecretToKeep } from './ASecretToKeep';

beforeEach(() => {
  jest.mocked(setStringAsync).mockClear();
});

describe('ASecretToKeep', () => {
  it('says what to do with it and shows it this once', async () => {
    const drawn = await render(
      <ASecretToKeep
        says="Copy this password now. It will not be shown again."
        secrets={[{ name: 'Password', value: 'abcd-efgh-ijkl' }]}
        onDone={jest.fn()}
      />,
    );

    expect(drawn.getByText('Copy this password now. It will not be shown again.')).toBeTruthy();
    expect(drawn.getByText('abcd-efgh-ijkl')).toBeTruthy();
    expect(drawn.queryByText('Password')).toBeNull();
  });

  it('copies it, and says so', async () => {
    const drawn = await render(
      <ASecretToKeep
        says="Keep this safe."
        secrets={[{ name: 'Password', value: 'abcd-efgh-ijkl' }]}
        onDone={jest.fn()}
      />,
    );

    expect(drawn.getByText('Copy')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Copy to clipboard' }));

    expect(setStringAsync).toHaveBeenCalledWith('abcd-efgh-ijkl');
    await waitFor(() => {
      expect(drawn.getByText('Copied')).toBeTruthy();
    });
  });

  it('names each part where there are several, with a row to copy each', async () => {
    const drawn = await render(
      <ASecretToKeep
        says="Keep these safe."
        secrets={[
          { name: 'Username', value: 'dan' },
          { name: 'Password', value: 'abcd-efgh-ijkl' },
        ]}
        onDone={jest.fn()}
      />,
    );

    expect(drawn.getAllByText('Username')).toHaveLength(2);

    await userEvent.press(drawn.getByRole('button', { name: 'Password' }));

    expect(setStringAsync).toHaveBeenCalledWith('abcd-efgh-ijkl');
    await waitFor(() => {
      expect(drawn.getAllByText('Copied')).toHaveLength(1);
    });
    expect(drawn.getAllByText('Copy')).toHaveLength(1);
  });

  it('says it is kept once somebody is done', async () => {
    const onDone = jest.fn();
    const drawn = await render(
      <ASecretToKeep
        says="Keep this safe."
        secrets={[{ name: 'Password', value: 'abcd-efgh-ijkl' }]}
        onDone={onDone}
      />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Done' }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ASecretToKeep.displayName).toBe('ASecretToKeep');
  });
});
