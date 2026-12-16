import { render, userEvent, waitFor } from '@testing-library/react-native';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenu } from '@ValenceMobile/testing/theMenu';
import { say } from '@ValenceI18n/say';
import { AnAllowanceChoice } from './AnAllowanceChoice';

const WEEKDAYS = say('screens.householdProfiles.weekdays');

const NO_LIMIT = say('common.noLimit');

const DONE = say('common.done');

const HOURS = say('screens.adminArea.addTriggerDialog.hours');

const MINUTES = say('screens.adminArea.addTriggerDialog.minutes');

const AN_HOUR_AND_A_HALF = `${WEEKDAYS}, ${hoursInWords(1.5)}`;

const UNLIMITED = `${WEEKDAYS}, ${NO_LIMIT}`;

describe('AnAllowanceChoice', () => {
  it('says which days it is for and the allowance', async () => {
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={90} onChange={jest.fn()} />,
    );

    expect(drawn.getByText(WEEKDAYS)).toBeTruthy();
    expect(drawn.getByText(hoursInWords(1.5))).toBeTruthy();
    expect(drawn.getByRole('button', { name: AN_HOUR_AND_A_HALF })).toBeTruthy();
  });

  it('says there is no limit where there is none', async () => {
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={null} onChange={jest.fn()} />,
    );

    expect(drawn.getByText(NO_LIMIT)).toBeTruthy();
    expect(drawn.getByRole('button', { name: UNLIMITED })).toBeTruthy();
  });

  it('opens onto wheels turned to the allowance', async () => {
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={90} onChange={jest.fn()} />,
    );

    expect(drawn.queryByRole('button', { name: DONE })).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: AN_HOUR_AND_A_HALF }));

    expect(await drawn.findByRole('button', { name: DONE })).toBeTruthy();
    expect(theMenu(HOURS).props.selection).toBe('1');
    expect(theMenu(MINUTES).props.selection).toBe('30');
  });

  it('opens onto an hour where there is no limit', async () => {
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={null} onChange={jest.fn()} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: UNLIMITED }));

    expect(await drawn.findByRole('button', { name: DONE })).toBeTruthy();
    expect(theMenu(HOURS).props.selection).toBe('1');
    expect(theMenu(MINUTES).props.selection).toBe('0');
  });

  it('keeps what the wheels say when Done is pressed, and puts the sheet away', async () => {
    const onChange = jest.fn();
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={90} onChange={onChange} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: AN_HOUR_AND_A_HALF }));
    await chooseFromTheMenu(HOURS, '2');
    await userEvent.press(await drawn.findByRole('button', { name: DONE }));

    expect(onChange).toHaveBeenCalledWith(150);
    await waitFor(() => {
      expect(drawn.queryByRole('button', { name: DONE })).toBeNull();
    });
  });

  it('says nothing changed where Done is pressed on the allowance it had', async () => {
    const onChange = jest.fn();
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={90} onChange={onChange} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: AN_HOUR_AND_A_HALF }));
    await userEvent.press(await drawn.findByRole('button', { name: DONE }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes the limit away when No limit is pressed', async () => {
    const onChange = jest.fn();
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={90} onChange={onChange} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: AN_HOUR_AND_A_HALF }));
    await userEvent.press(await drawn.findByRole('button', { name: NO_LIMIT }));

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('says nothing changed where No limit is pressed on no limit', async () => {
    const onChange = jest.fn();
    const drawn = await render(
      <AnAllowanceChoice title={WEEKDAYS} value={null} onChange={onChange} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: UNLIMITED }));
    await userEvent.press(await drawn.findByRole('button', { name: NO_LIMIT }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AnAllowanceChoice.displayName).toBe('AnAllowanceChoice');
  });
});
