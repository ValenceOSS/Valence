import { render, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { theMenuChoices } from '@ValenceMobile/testing/theMenuChoices';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ADurationWheels } from './ADurationWheels';

const HOURS = say('screens.adminArea.addTriggerDialog.hours');

const MINUTES = say('screens.adminArea.addTriggerDialog.minutes');

const EVERY_FIVE = Array.from({ length: 12 }, (_, at) =>
  sayCount('common.count.minutesShort', at * 5),
);

describe('ADurationWheels', () => {
  it('offers every hour up to the most it allows, and minutes in fives', async () => {
    await render(<ADurationWheels minutes={90} mostHours={2} onChange={jest.fn()} />);

    expect(theMenuChoices(HOURS)).toEqual([
      sayCount('common.count.hoursShort', 0),
      sayCount('common.count.hoursShort', 1),
      sayCount('common.count.hoursShort', 2),
    ]);
    expect(theMenuChoices(MINUTES)).toEqual(EVERY_FIVE);
  });

  it('turns the wheels to the length it is given', async () => {
    await render(<ADurationWheels minutes={90} mostHours={12} onChange={jest.fn()} />);

    expect(theMenu(HOURS).props.selection).toBe('1');
    expect(theMenu(MINUTES).props.selection).toBe('30');
  });

  it('offers no 0 min beside 0 h', async () => {
    await render(<ADurationWheels minutes={15} mostHours={12} onChange={jest.fn()} />);

    expect(theMenuChoices(MINUTES)).toEqual(EVERY_FIVE.slice(1));
  });

  it('offers only 0 min beside the most hours', async () => {
    await render(<ADurationWheels minutes={120} mostHours={2} onChange={jest.fn()} />);

    expect(theMenuChoices(MINUTES)).toEqual([sayCount('common.count.minutesShort', 0)]);
  });

  it('says the length chosen on either wheel, in minutes', async () => {
    const onChange = jest.fn();
    await render(<ADurationWheels minutes={90} mostHours={12} onChange={onChange} />);

    await chooseFromTheMenu(HOURS, '3');

    expect(onChange).toHaveBeenLastCalledWith(210);

    await chooseFromTheMenu(MINUTES, '45');

    expect(onChange).toHaveBeenLastCalledWith(105);
  });

  it('never comes to less than five minutes', async () => {
    const onChange = jest.fn();
    await render(<ADurationWheels minutes={60} mostHours={12} onChange={onChange} />);

    await chooseFromTheMenu(HOURS, '0');

    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('never comes to more than the most hours', async () => {
    const onChange = jest.fn();
    await render(<ADurationWheels minutes={90} mostHours={2} onChange={onChange} />);

    await chooseFromTheMenu(HOURS, '2');

    expect(onChange).toHaveBeenCalledWith(120);
  });

  describe('where the phone has no wheels', () => {
    const was = Platform.OS;

    beforeEach(() => {
      Platform.OS = 'android';
    });

    afterEach(() => {
      Platform.OS = was;
    });

    it('says the length in words between a step down and a step up', async () => {
      const drawn = await render(
        <ADurationWheels minutes={90} mostHours={12} onChange={jest.fn()} />,
      );

      expect(drawn.getByText(hoursInWords(1.5))).toBeTruthy();
      expect(drawn.getAllByRole('button')).toHaveLength(2);
    });

    it('steps five minutes either way', async () => {
      const onChange = jest.fn();
      const drawn = await render(
        <ADurationWheels minutes={90} mostHours={12} onChange={onChange} />,
      );
      const fewer = drawn.getByRole('button', { name: say('phone.theScreenTime.fiveMinutesLess') });
      const more = drawn.getByRole('button', { name: say('phone.theScreenTime.fiveMinutesMore') });

      await userEvent.press(fewer);

      expect(onChange).toHaveBeenLastCalledWith(85);

      await userEvent.press(more);

      expect(onChange).toHaveBeenLastCalledWith(95);
    });

    it('steps no lower than five minutes and no higher than the most hours', async () => {
      const onChange = jest.fn();
      const drawn = await render(<ADurationWheels minutes={5} mostHours={1} onChange={onChange} />);
      const fewer = drawn.getByRole('button', { name: say('phone.theScreenTime.fiveMinutesLess') });

      await userEvent.press(fewer);

      expect(onChange).toHaveBeenLastCalledWith(5);

      await drawn.rerender(<ADurationWheels minutes={60} mostHours={1} onChange={onChange} />);

      const more = drawn.getByRole('button', { name: say('phone.theScreenTime.fiveMinutesMore') });

      await userEvent.press(more);

      expect(onChange).toHaveBeenLastCalledWith(60);
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ADurationWheels.displayName).toBe('ADurationWheels');
  });
});
