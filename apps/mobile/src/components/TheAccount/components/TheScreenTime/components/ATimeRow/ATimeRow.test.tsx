import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import { theColours } from '@ValenceMobile/theme/theColours';
import { say } from '@ValenceI18n/say';
import { ATimeRow } from './ATimeRow';

const STARTS = say('screens.householdProfiles.bedtimeStarts');

const CLASH = say('screens.householdProfiles.bedtimeCannotStartAndEndTogether');

/**
 * The system's own time picker, found by what the time is.
 *
 * @param title - What the time is.
 * @returns The picker as drawn.
 */
const theTimePicker = (title: string) => {
  const [picker] = screen.container.queryAll(
    (one) => one.props.title === title && 'selection' in one.props,
  );

  if (picker === undefined) {
    throw new Error(`No time picker for ${title} was drawn.`);
  }

  return picker;
};

describe('ATimeRow', () => {
  it('says what the time is, on the system’s own picker set to it', async () => {
    const drawn = await render(
      <ATimeRow title={STARTS} minute={20 * 60 + 30} problem={null} onChange={jest.fn()} />,
    );

    expect(drawn.getByText(STARTS)).toBeTruthy();
    expect(theTimePicker(STARTS).props.selection).toBe(new Date(2000, 0, 1, 20, 30).toISOString());
  });

  it('says the time picked, in minutes since midnight', async () => {
    const onChange = jest.fn();
    await render(<ATimeRow title={STARTS} minute={20 * 60} problem={null} onChange={onChange} />);

    await fireEvent(theTimePicker(STARTS), 'dateChange', {
      nativeEvent: { date: new Date(2000, 0, 1, 21, 45).toISOString() },
    });

    expect(onChange).toHaveBeenCalledWith(21 * 60 + 45);
  });

  it('says what is wrong with the time beneath it, in red', async () => {
    const drawn = await render(
      <ATimeRow title={STARTS} minute={20 * 60} problem={CLASH} onChange={jest.fn()} />,
    );

    expect(drawn.getByText(CLASH)).toHaveStyle({ color: theColours.light.danger });
  });

  it('says nothing is wrong where nothing is', async () => {
    const drawn = await render(
      <ATimeRow title={STARTS} minute={20 * 60} problem={null} onChange={jest.fn()} />,
    );

    expect(drawn.queryByText(CLASH)).toBeNull();
  });

  describe('where the phone has no such picker', () => {
    const was = Platform.OS;
    const earlier = say('phone.theScreenTime.fieldEarlier', { field: STARTS });
    const later = say('phone.theScreenTime.fieldLater', { field: STARTS });

    beforeEach(() => {
      Platform.OS = 'android';
    });

    afterEach(() => {
      Platform.OS = was;
    });

    it('says the time between a step earlier and a step later', async () => {
      const drawn = await render(
        <ATimeRow title={STARTS} minute={20 * 60} problem={null} onChange={jest.fn()} />,
      );

      expect(drawn.getByText(clockTimeOf(20 * 60))).toBeTruthy();
      expect(drawn.getByRole('button', { name: earlier })).toBeTruthy();
      expect(drawn.getByRole('button', { name: later })).toBeTruthy();
    });

    it('steps a quarter of an hour either way', async () => {
      const onChange = jest.fn();
      const drawn = await render(
        <ATimeRow title={STARTS} minute={20 * 60} problem={null} onChange={onChange} />,
      );

      await userEvent.press(drawn.getByRole('button', { name: earlier }));

      expect(onChange).toHaveBeenLastCalledWith(20 * 60 - 15);

      await userEvent.press(drawn.getByRole('button', { name: later }));

      expect(onChange).toHaveBeenLastCalledWith(20 * 60 + 15);
    });

    it('steps round midnight either way', async () => {
      const onChange = jest.fn();
      const drawn = await render(
        <ATimeRow title={STARTS} minute={0} problem={null} onChange={onChange} />,
      );

      await userEvent.press(drawn.getByRole('button', { name: earlier }));

      expect(onChange).toHaveBeenLastCalledWith(23 * 60 + 45);

      await drawn.rerender(
        <ATimeRow title={STARTS} minute={23 * 60 + 45} problem={null} onChange={onChange} />,
      );
      await userEvent.press(drawn.getByRole('button', { name: later }));

      expect(onChange).toHaveBeenLastCalledWith(0);
    });

    it('still says what is wrong with the time', async () => {
      const drawn = await render(
        <ATimeRow title={STARTS} minute={20 * 60} problem={CLASH} onChange={jest.fn()} />,
      );

      expect(drawn.getByText(CLASH)).toHaveStyle({ color: theColours.light.danger });
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ATimeRow.displayName).toBe('ATimeRow');
  });
});
