import { fireEvent, render } from '@testing-library/react-native';
import { ALibrarySwitch } from './ALibrarySwitch';

describe('ALibrarySwitch', () => {
  it('names the library beside a switch that says what it does', async () => {
    const drawn = await render(
      <ALibrarySwitch
        kind="movies"
        name="Films"
        label="Show Films on the home page"
        isOn
        onToggle={jest.fn()}
      />,
    );

    expect(drawn.getByText('Films')).toBeTruthy();
    expect(
      drawn.getByRole('switch', { name: 'Show Films on the home page', checked: true }),
    ).toBeTruthy();
  });

  it('says what it was turned to', async () => {
    const onToggle = jest.fn();
    const drawn = await render(
      <ALibrarySwitch
        kind={undefined}
        name="Films"
        label="Show Films on the home page"
        isOn={false}
        onToggle={onToggle}
      />,
    );

    await fireEvent(
      drawn.getByRole('switch', { name: 'Show Films on the home page' }),
      'valueChange',
      true,
    );

    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ALibrarySwitch.displayName).toBe('ALibrarySwitch');
  });
});
