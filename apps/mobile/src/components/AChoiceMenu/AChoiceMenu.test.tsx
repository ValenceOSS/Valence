import { render, screen } from '@testing-library/react-native';
import { background, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { theColours } from '@ValenceMobile/theme/theColours';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { theMenuChoices } from '@ValenceMobile/testing/theMenuChoices';
import { AChoiceMenu } from './AChoiceMenu';

const LASTS = [
  { id: 'day', label: 'A day' },
  { id: 'week', label: 'A week' },
  { id: 'never', label: 'Until I stop it' },
] as const;

/**
 * The button that opens the menu, whose modifiers say how it is drawn.
 *
 * @returns The button.
 */
const theButton = () => {
  const [button] = screen.container.queryAll(
    (one) => one.props.spacing === 6 && Array.isArray(one.props.modifiers),
  );

  if (button === undefined) {
    throw new Error('No button opens the menu.');
  }

  return button;
};

describe('AChoiceMenu', () => {
  it('offers every choice, however many there are, showing the one chosen', async () => {
    await render(
      <AChoiceMenu label="Link works for" items={LASTS} value="week" onSelect={jest.fn()} />,
    );

    expect(theMenuChoices('Link works for')).toEqual(['A day', 'A week', 'Until I stop it']);
    expect(theMenu('Link works for').props.selection).toBe('week');
  });

  it('says which was chosen', async () => {
    const onSelect = jest.fn();
    await render(
      <AChoiceMenu label="Link works for" items={LASTS} value="week" onSelect={onSelect} />,
    );

    await chooseFromTheMenu('Link works for', 'day');

    expect(onSelect).toHaveBeenCalledWith('day');
  });

  it('ignores a choice it never offered', async () => {
    const onSelect = jest.fn();
    await render(
      <AChoiceMenu label="Link works for" items={LASTS} value="week" onSelect={onSelect} />,
    );

    await chooseFromTheMenu('Link works for', 'year');

    expect(onSelect).not.toHaveBeenCalled();
  });

  it('draws its button lit faintly in the page’s ink', async () => {
    await render(
      <AChoiceMenu label="Link works for" items={LASTS} value="week" onSelect={jest.fn()} />,
    );

    expect(theButton().props.modifiers).toContainEqual(background(`${theColours.light.text}1f`));
    expect(theButton().props.modifiers).toContainEqual(foregroundStyle(theColours.light.text));
  });

  it('draws a plain one as a settings row’s value, in quieter ink with nothing behind it', async () => {
    await render(
      <AChoiceMenu
        label="Link works for"
        items={LASTS}
        value="week"
        onSelect={jest.fn()}
        isPlain
      />,
    );

    expect(theButton().props.modifiers).toEqual([
      padding({ vertical: 9 }),
      foregroundStyle(theColours.light.textMuted),
    ]);
  });

  it('still offers every choice, and says which was chosen, when plain', async () => {
    const onSelect = jest.fn();

    await render(
      <AChoiceMenu label="Link works for" items={LASTS} value="week" onSelect={onSelect} isPlain />,
    );

    expect(theMenuChoices('Link works for')).toEqual(['A day', 'A week', 'Until I stop it']);

    await chooseFromTheMenu('Link works for', 'never');

    expect(onSelect).toHaveBeenCalledWith('never');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AChoiceMenu.displayName).toBe('AChoiceMenu');
  });
});
