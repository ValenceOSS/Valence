import { render, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { theMenuChoices } from '@ValenceMobile/testing/theMenuChoices';
import { say } from '@ValenceI18n/say';
import { AChoiceRow } from './AChoiceRow';

const TITLE = say('screens.householdProfiles.whatCounts');

const EVERYTHING = say('common.everything');

const ONLY_VIDEO = say('screens.householdProfiles.onlyVideo');

const ITEMS = [
  { id: 'everything', label: EVERYTHING },
  { id: 'video', label: ONLY_VIDEO },
];

describe('AChoiceRow', () => {
  it('says what is being chosen, beside a menu of the choices with the one chosen', async () => {
    const drawn = await render(
      <AChoiceRow title={TITLE} items={ITEMS} value="everything" onSelect={jest.fn()} />,
    );

    expect(drawn.getByText(TITLE)).toBeTruthy();
    expect(theMenuChoices(TITLE)).toEqual([EVERYTHING, ONLY_VIDEO]);
    expect(theMenu(TITLE).props.selection).toBe('everything');
  });

  it('says which was chosen', async () => {
    const onSelect = jest.fn();
    await render(<AChoiceRow title={TITLE} items={ITEMS} value="everything" onSelect={onSelect} />);

    await chooseFromTheMenu(TITLE, 'video');

    expect(onSelect).toHaveBeenCalledWith('video');
  });

  describe('where the phone has no such menu', () => {
    const was = Platform.OS;

    beforeEach(() => {
      Platform.OS = 'android';
    });

    afterEach(() => {
      Platform.OS = was;
    });

    it('lays the choices out side by side, the one chosen picked', async () => {
      const drawn = await render(
        <AChoiceRow title={TITLE} items={ITEMS} value="everything" onSelect={jest.fn()} />,
      );

      expect(drawn.getByRole('button', { name: EVERYTHING, selected: true })).toBeTruthy();
      expect(drawn.getByRole('button', { name: ONLY_VIDEO, selected: false })).toBeTruthy();
    });

    it('says which was chosen', async () => {
      const onSelect = jest.fn();
      const drawn = await render(
        <AChoiceRow title={TITLE} items={ITEMS} value="everything" onSelect={onSelect} />,
      );

      await userEvent.press(drawn.getByRole('button', { name: ONLY_VIDEO }));

      expect(onSelect).toHaveBeenCalledWith('video');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AChoiceRow.displayName).toBe('AChoiceRow');
  });
});
