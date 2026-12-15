import { render } from '@testing-library/react-native';
import { ACornerWord } from './ACornerWord';

describe('ACornerWord', () => {
  it('shows its word, and says what it means in full out loud', async () => {
    const drawn = await render(<ACornerWord word="#2" label="Dune Chronicles, book 2" />);

    expect(drawn.getByText('#2')).toBeTruthy();
    expect(drawn.getByRole('image', { name: 'Dune Chronicles, book 2' })).toBeTruthy();
  });

  it('says its word out loud, where it was told nothing more', async () => {
    const drawn = await render(<ACornerWord word="New" />);

    expect(drawn.getByRole('image', { name: 'New' })).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ACornerWord.displayName).toBe('ACornerWord');
  });
});
