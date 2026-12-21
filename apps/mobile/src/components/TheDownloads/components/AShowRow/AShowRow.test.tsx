import { createElement as mockCreateElement } from 'react';
import { Text as mockText } from 'react-native';
import { render, userEvent } from '@testing-library/react-native';
import { AShowRow } from './AShowRow';

jest.mock('@ValenceMobile/components/ARemotePicture/ARemotePicture', () => ({
  ARemotePicture: ({ uri }: { uri: string }) => mockCreateElement(mockText, null, uri),
}));

describe('AShowRow', () => {
  it('names the programme and says what of it is downloaded', async () => {
    const drawn = await render(
      <AShowRow show="Severance" artwork={null} facts="3 episodes · 4.2 GB" onPress={jest.fn()} />,
    );

    expect(drawn.getByText('Severance')).toBeTruthy();
    expect(drawn.getByText('3 episodes · 4.2 GB')).toBeTruthy();
  });

  it('opens the programme’s episodes when pressed', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <AShowRow show="Severance" artwork={null} facts="3 episodes" onPress={onPress} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Severance' }));

    expect(onPress).toHaveBeenCalled();
  });

  it('draws the programme’s poster where it has one', async () => {
    const drawn = await render(
      <AShowRow
        show="Severance"
        artwork="/api/media/s1/poster"
        facts="3 episodes"
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByText('/api/media/s1/poster')).toBeTruthy();
  });
});
