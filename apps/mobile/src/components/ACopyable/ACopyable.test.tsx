import { fireEvent, render } from '@testing-library/react-native';
import { setStringAsync } from 'expo-clipboard';
import { ACopyable } from './ACopyable';

describe('ACopyable', () => {
  it('copies what it holds to the clipboard when pressed, and says so', async () => {
    const drawn = await render(<ACopyable value="https://valence.example.com" name="Address" />);

    expect(drawn.getByText('Copy')).toBeTruthy();

    await fireEvent.press(drawn.getByLabelText('Copy Address'));

    expect(setStringAsync).toHaveBeenCalledWith('https://valence.example.com');
    expect(await drawn.findByText('Copied')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ACopyable.displayName).toBe('ACopyable');
  });
});
