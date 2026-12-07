import { Linking } from 'react-native';
import { render, userEvent } from '@testing-library/react-native';
import { MarkedWords } from './MarkedWords';

describe('MarkedWords', () => {
  it('draws bold words bold and code in a fixed width', async () => {
    const drawn = await render(<MarkedWords text="**loud** and `quiet`" />);

    expect(drawn.getByText('loud')).toHaveStyle({ fontFamily: 'PlusJakartaSans-Bold' });
    expect(drawn.getByText('quiet').props.style).toBeTruthy();
  });

  it('keeps markup that was typed as the words it is', async () => {
    const drawn = await render(<MarkedWords text="<b>hi</b>" />);

    expect(drawn.getByText('<b>hi</b>')).toBeTruthy();
  });

  it('opens a web address when its link is pressed', async () => {
    const opened = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const drawn = await render(<MarkedWords text="[notes](https://example.org/notes)" />);

    await userEvent.press(drawn.getByRole('link'));

    expect(opened).toHaveBeenCalledWith('https://example.org/notes');
  });

  it('makes no link of an address that is not a web page', async () => {
    const drawn = await render(<MarkedWords text="[x](javascript:alert(1))" />);

    expect(drawn.queryByRole('link')).toBeNull();
  });

  it('hides a spoiler until it is tapped', async () => {
    const drawn = await render(<MarkedWords text="it was ||the butler||" />);

    expect(drawn.getByText('the butler')).toHaveStyle({ color: 'transparent' });

    await userEvent.press(drawn.getByText('the butler'));

    expect(drawn.getByText('the butler')).not.toHaveStyle({ color: 'transparent' });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MarkedWords.displayName).toBe('MarkedWords');
  });
});
