import { Clock } from '@keyline-icons/react-native';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';
import { SettingRow } from '@ValenceTv/components/SettingRow/SettingRow';
import { OVER_THE_LIGHTS } from '@ValenceTv/theme/OVER_THE_LIGHTS';
import { tokens } from '@ValenceTv/theme/tokens';

const rowOf = (drawn: RenderResult, label: string) => drawn.getByText(label).parent?.parent;

describe('SettingRow', () => {
  it('says what it is, what it does and how it stands, all in one name for VoiceOver', async () => {
    const drawn = await render(
      <SettingRow
        label="Theme"
        hint="How Valence looks"
        detail="Dark"
        icon={Clock}
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'Theme, How Valence looks, Dark' })).toBeTruthy();
    expect(drawn.getByText('How Valence looks')).toHaveStyle({ color: OVER_THE_LIGHTS.color });
    expect(drawn.getByText('Dark')).toHaveStyle({ color: OVER_THE_LIGHTS.color });
  });

  it('is named by its label alone where it says nothing more', async () => {
    const drawn = await render(<SettingRow label="Sign out" onPress={jest.fn()} />);

    expect(drawn.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('says how it stands more strongly where it is set', async () => {
    const drawn = await render(
      <SettingRow label="Skip intros" detail="On" isSet onPress={jest.fn()} />,
    );

    expect(drawn.getByText('On')).toHaveStyle({ color: tokens.colours.text });
  });

  it('counts what is waiting in what it opens, and nothing when nothing is', async () => {
    const waiting = await render(<SettingRow label="Requests" count={3} onPress={jest.fn()} />);

    expect(waiting.getByText('3')).toBeTruthy();

    const none = await render(<SettingRow label="Requests" count={0} onPress={jest.fn()} />);

    expect(none.queryByText('0')).toBeNull();
  });

  it('draws an arrow only where pressing it opens something', async () => {
    const opens = await render(<SettingRow label="Theme" opensAList onPress={jest.fn()} />);
    const changes = await render(<SettingRow label="Theme" onPress={jest.fn()} />);

    expect(rowOf(opens, 'Theme')?.children).toHaveLength(2);
    expect(rowOf(changes, 'Theme')?.children).toHaveLength(1);
  });

  it('writes a row that cannot be taken back in red', async () => {
    const drawn = await render(<SettingRow label="Sign out" isDanger onPress={jest.fn()} />);

    expect(drawn.getByText('Sign out')).toHaveStyle({ color: tokens.colours.danger });
  });

  it('turns white with dark words where the remote is on it', async () => {
    const drawn = await render(
      <SettingRow label="Sign out" detail="Jo" isDanger onPress={jest.fn()} />,
    );

    await fireEvent(drawn.getByRole('button', { name: 'Sign out, Jo' }), 'focus');

    expect(rowOf(drawn, 'Sign out')).toHaveStyle({ backgroundColor: '#ffffff' });
    expect(drawn.getByText('Sign out')).toHaveStyle({ color: tokens.colours.onWhite });
    expect(drawn.getByText('Jo')).toHaveStyle({ color: tokens.colours.onWhite });
  });

  it('keeps a softer fill while its page is showing', async () => {
    const drawn = await render(<SettingRow label="Theme" isMarked onPress={jest.fn()} />);

    expect(rowOf(drawn, 'Theme')).toHaveStyle({ backgroundColor: 'rgba(255,255,255,0.12)' });
  });

  it('says when it is pressed and when the remote lands on it', async () => {
    const onPress = jest.fn();
    const onFocus = jest.fn();
    const drawn = await render(<SettingRow label="Theme" onPress={onPress} onFocus={onFocus} />);

    await fireEvent(drawn.getByRole('button', { name: 'Theme' }), 'focus');
    await userEvent.press(drawn.getByRole('button', { name: 'Theme' }));

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SettingRow.displayName).toBe('SettingRow');
  });
});
