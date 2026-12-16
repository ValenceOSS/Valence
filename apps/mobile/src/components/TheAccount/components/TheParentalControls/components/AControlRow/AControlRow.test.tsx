import { fireEvent, render } from '@testing-library/react-native';
import { AControlRow } from './AControlRow';

describe('AControlRow', () => {
  it('says what the control is and what it does', async () => {
    const drawn = await render(
      <AControlRow
        title="Requests"
        detail="Ask for things to be added"
        label="Let Sam ask for things"
        isOn
        onToggle={jest.fn()}
      />,
    );

    expect(drawn.getByText('Requests')).toBeTruthy();
    expect(drawn.getByText('Ask for things to be added')).toBeTruthy();
  });

  it('names its switch for anybody who cannot see the row, and shows whether it is on', async () => {
    const drawn = await render(
      <AControlRow
        title="Requests"
        detail="Ask for things to be added"
        label="Let Sam ask for things"
        isOn={false}
        onToggle={jest.fn()}
      />,
    );

    expect(
      drawn.getByRole('switch', { name: 'Let Sam ask for things', checked: false }),
    ).toBeTruthy();
  });

  it('says what it was switched to', async () => {
    const onToggle = jest.fn();
    const drawn = await render(
      <AControlRow
        title="Requests"
        detail="Ask for things to be added"
        label="Let Sam ask for things"
        isOn={false}
        onToggle={onToggle}
      />,
    );

    await fireEvent(
      drawn.getByRole('switch', { name: 'Let Sam ask for things' }),
      'valueChange',
      true,
    );

    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AControlRow.displayName).toBe('AControlRow');
  });
});
