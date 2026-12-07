import { Text } from 'react-native';
import { render, userEvent } from '@testing-library/react-native';
import { AFloatingCard } from './AFloatingCard';

describe('AFloatingCard', () => {
  it('rises with its name, what it holds and what stays along its foot', async () => {
    const drawn = await render(
      <AFloatingCard isOpen title="Pick your face" onClose={jest.fn()} footer={<Text>Save</Text>}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    expect(drawn.getByText('Pick your face')).toBeTruthy();
    expect(drawn.getByText('Faces')).toBeTruthy();
    expect(drawn.getByText('Save')).toBeTruthy();
  });

  it('is asked to go from its way to put it away', async () => {
    const onClose = jest.fn();
    const drawn = await render(
      <AFloatingCard isOpen title="Pick your face" onClose={onClose}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    await userEvent.press(drawn.getByLabelText('Close'));

    expect(onClose).toHaveBeenCalled();
  });

  it('draws nothing until it is out', async () => {
    const drawn = await render(
      <AFloatingCard isOpen={false} title="Pick your face" onClose={jest.fn()}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    expect(drawn.queryByText('Faces')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AFloatingCard.displayName).toBe('AFloatingCard');
  });
});
