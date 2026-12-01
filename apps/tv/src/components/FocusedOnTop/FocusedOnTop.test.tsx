import { useContext } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { grownCards } from '@ValenceTv/focus/grownCards';
import { HoldersAround } from '@ValenceTv/focus/HoldersAround';
import { FocusedOnTop } from '@ValenceTv/components/FocusedOnTop/FocusedOnTop';

const aCard = () => (
  <FocusedOnTop style={{ width: 420 }}>
    <Text>Arrival</Text>
  </FocusedOnTop>
);

const AGrowingCard = () => {
  const holders = useContext(HoldersAround);

  return (
    <Pressable
      onPress={() => {
        grownCards.raise(holders);
      }}
    >
      <Text>Arrival</Text>
    </Pressable>
  );
};

describe('FocusedOnTop', () => {
  it('sits among its neighbours while the remote is elsewhere', async () => {
    const drawn = await render(aCard());

    expect(drawn.getByText('Arrival').parent).not.toHaveStyle({ zIndex: 1 });
  });

  it('draws above them once the card it holds has grown, and goes back as it shrinks', async () => {
    const drawn = await render(
      <FocusedOnTop style={{ width: 420 }}>
        <AGrowingCard />
      </FocusedOnTop>,
    );

    expect(drawn.root).toHaveStyle({ width: 420 });
    await fireEvent.press(drawn.getByText('Arrival'));
    expect(drawn.root).toHaveStyle({ zIndex: 1 });

    await act(() => {
      grownCards.raise([]);
    });
    expect(drawn.root).not.toHaveStyle({ zIndex: 1 });
  });

  it('keeps the layout it is given, and tells the list where it went', async () => {
    const onLayout = jest.fn();
    const drawn = await render(
      <FocusedOnTop style={{ width: 420 }} onLayout={onLayout}>
        <Text>Arrival</Text>
      </FocusedOnTop>,
    );
    const holder = drawn.getByText('Arrival').parent;

    expect(holder).toHaveStyle({ width: 420 });

    if (holder !== null) {
      await fireEvent(holder, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 420, height: 236 } },
      });
    }

    expect(onLayout).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FocusedOnTop.displayName).toBe('FocusedOnTop');
  });
});
