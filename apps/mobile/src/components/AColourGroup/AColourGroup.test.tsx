import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { colourName } from '@ValenceClient/profiles/colourName';
import { say } from '@ValenceI18n/say';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { AColourGroup } from './AColourGroup';

/**
 * Lays the ready colours out across a card as wide as a phone's, as they wait to be before drawing.
 */
const layTheSwatchesOut = async () => {
  const [row] = theDrawnRoot().queryAll(
    (node) => node.props.onLayout !== undefined && node.children.length === 0,
  );

  if (row === undefined) {
    throw new Error('No row of colours waits to be laid out.');
  }

  await fireEvent(row, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 330, height: 120 } },
  });
};

describe('AColourGroup', () => {
  it('is headed by what it chooses', async () => {
    await render(<AColourGroup value="#e8503a" onChoose={jest.fn()} />);

    expect(screen.getByText(say('common.colour'))).toBeTruthy();
  });

  it('marks the ready colour chosen, and not the picker', async () => {
    await render(<AColourGroup value="#E8503A" onChoose={jest.fn()} />);
    await layTheSwatchesOut();

    expect(screen.getByRole('button', { name: colourName('#e8503a') })).toBeSelected();
    expect(
      screen.getByRole('button', { name: say('screens.colourChoice.customColour') }),
    ).not.toBeSelected();
  });

  it('passes a ready colour on as soon as it is pressed', async () => {
    const onChoose = jest.fn();

    await render(<AColourGroup value="#e8503a" onChoose={onChoose} />);
    await layTheSwatchesOut();
    await fireEvent.press(screen.getByRole('button', { name: colourName('#3ac47d') }));

    expect(onChoose).toHaveBeenCalledWith('#3ac47d');
  });

  it('marks the picker chosen for a colour of its own', async () => {
    await render(<AColourGroup value="#123456" onChoose={jest.fn()} />);

    expect(
      screen.getByRole('button', { name: say('screens.colourChoice.customColour') }),
    ).toBeSelected();
  });

  it('passes on a colour from the picker only once it has stayed put, and only the last', async () => {
    const onChoose = jest.fn();

    await render(<AColourGroup value="#123456" onChoose={onChoose} />);
    await fireEvent.press(
      screen.getByRole('button', { name: say('screens.colourChoice.customColour') }),
    );
    await fireEvent.changeText(screen.getByDisplayValue('#123456'), '#223344');
    await fireEvent.changeText(screen.getByDisplayValue('#223344'), '#334455');

    expect(onChoose).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(onChoose).toHaveBeenCalledWith('#334455');
    });
    expect(onChoose).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AColourGroup.displayName).toBe('AColourGroup');
  });
});
