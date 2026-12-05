import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AWhenDrawn } from '@ValenceMobile/components/AWhenDrawn/AWhenDrawn';

describe('AWhenDrawn', () => {
  it('draws what it holds, and says it was drawn only the once', async () => {
    const onDrawn = jest.fn();
    const drawn = await render(
      <AWhenDrawn onDrawn={onDrawn}>
        <Text>Inside</Text>
      </AWhenDrawn>,
    );

    await drawn.rerender(
      <AWhenDrawn
        onDrawn={() => {
          onDrawn();
        }}
      >
        <Text>Inside</Text>
      </AWhenDrawn>,
    );

    expect(drawn.getByText('Inside')).toBeTruthy();
    expect(onDrawn).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AWhenDrawn.displayName).toBe('AWhenDrawn');
  });
});
