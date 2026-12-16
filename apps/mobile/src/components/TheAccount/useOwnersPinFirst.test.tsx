import { Alert, Text } from 'react-native';
import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { say } from '@ValenceI18n/say';
import { useOwnersPinFirst } from './useOwnersPinFirst';

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

const OWNER = aProfile({ name: 'Dan', isOwner: true, hasPin: false });

const KID = aProfile({ id: '00000000-0000-4000-8000-000000000003', name: 'Mia', isOwner: false });

const WHY = say('screens.householdProfiles.chooseYourPinFirst');

const PIN = say('screens.whoIsWatching.newPin');

const AGAIN = say('screens.whoIsWatching.typeThePinAgain');

/**
 * A page that makes one change behind the owner's PIN, once the profiles have been read, and draws
 * the sheet that asks for it.
 *
 * @param props - What the page is given.
 * @param props.then - The change.
 * @returns The page.
 */
const APage = ({ then }: { then: () => Promise<void> }) => {
  const { first, sheet } = useOwnersPinFirst();
  const list = useQuery(profileQueries.list());

  return list.data === undefined ? null : (
    <>
      <Text
        onPress={() => {
          first(then);
        }}
      >
        make the change
      </Text>
      {sheet}
    </>
  );
};

/**
 * A page that makes one change behind the owner's PIN whether or not the profiles have been read.
 *
 * @param props - What the page is given.
 * @param props.then - The change.
 * @returns The page.
 */
const AnEagerPage = ({ then }: { then: () => Promise<void> }) => {
  const { first, sheet } = useOwnersPinFirst();

  return (
    <>
      <Text
        onPress={() => {
          first(then);
        }}
      >
        make the change
      </Text>
      {sheet}
    </>
  );
};

/**
 * Draws the page and makes the change, once the profiles have been read.
 *
 * @param then - The change it makes.
 * @returns What was drawn.
 */
const makeTheChange = async (then: () => Promise<void>) => {
  const drawn = await render(<APage then={then} />, { wrapper: CacheScope });

  await userEvent.press(await drawn.findByText('make the change'));

  return drawn;
};

/**
 * Types the same PIN into both fields and saves it.
 *
 * @param drawn - What was drawn.
 * @param pin - The PIN.
 */
const chooseAPin = async (drawn: Awaited<ReturnType<typeof makeTheChange>>, pin: string) => {
  await fireEvent.changeText(drawn.getByLabelText(PIN), pin);
  await fireEvent.changeText(drawn.getByLabelText(AGAIN), pin);
  await userEvent.press(drawn.getByRole('button', { name: say('common.save') }));
};

beforeEach(() => {
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest
    .mocked(fetchProfileList)
    .mockReset()
    .mockResolvedValue({ profiles: [OWNER, KID], chosenProfileId: OWNER.id });
});

describe('useOwnersPinFirst', () => {
  it('makes the change at once where the owner has a PIN', async () => {
    jest.mocked(fetchProfileList).mockResolvedValue({
      profiles: [{ ...OWNER, hasPin: true }, KID],
      chosenProfileId: OWNER.id,
    });

    const then = jest.fn(() => Promise.resolve());
    const drawn = await makeTheChange(then);

    expect(then).toHaveBeenCalled();
    expect(drawn.queryByText(WHY)).toBeNull();
  });

  it('asks the owner for a PIN first where they have none, and holds the change', async () => {
    const then = jest.fn(() => Promise.resolve());
    const drawn = await makeTheChange(then);

    expect(await drawn.findByText(WHY)).toBeTruthy();
    expect(
      drawn.getByText(say('screens.householdProfiles.pinForName', { name: 'Dan' })),
    ).toBeTruthy();
    expect(then).not.toHaveBeenCalled();
  });

  it('keeps the owner’s new PIN, then makes the change', async () => {
    const then = jest.fn(() => Promise.resolve());
    const drawn = await makeTheChange(then);

    expect(await drawn.findByText(WHY)).toBeTruthy();
    await chooseAPin(drawn, '2468');

    await waitFor(() => {
      expect(then).toHaveBeenCalled();
    });
    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${OWNER.id}/pin`,
      method: 'PUT',
      body: { pin: '2468' },
    });
  });

  it('makes no change where the PIN is refused, and says why', async () => {
    jest.mocked(changeProfiles).mockResolvedValue('That PIN is too easy to guess.');

    const then = jest.fn(() => Promise.resolve());
    const drawn = await makeTheChange(then);

    expect(await drawn.findByText(WHY)).toBeTruthy();
    await chooseAPin(drawn, '1111');

    expect(await drawn.findByText('That PIN is too easy to guess.')).toBeTruthy();
    expect(then).not.toHaveBeenCalled();
  });

  it('waits for the profiles to be read before making the change', async () => {
    let answer: (list: Awaited<ReturnType<typeof fetchProfileList>>) => void = () => undefined;

    jest.mocked(fetchProfileList).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const then = jest.fn(() => Promise.resolve());
    const drawn = await render(<AnEagerPage then={then} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByText('make the change'));

    expect(then).not.toHaveBeenCalled();

    answer({ profiles: [{ ...OWNER, hasPin: true }, KID], chosenProfileId: OWNER.id });

    await waitFor(() => {
      expect(then).toHaveBeenCalled();
    });
  });

  it('asks for the owner’s PIN once the profiles are read, where the owner has none', async () => {
    let answer: (list: Awaited<ReturnType<typeof fetchProfileList>>) => void = () => undefined;

    jest.mocked(fetchProfileList).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const then = jest.fn(() => Promise.resolve());
    const drawn = await render(<AnEagerPage then={then} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByText('make the change'));
    answer({ profiles: [OWNER, KID], chosenProfileId: OWNER.id });

    expect(await drawn.findByText(WHY)).toBeTruthy();
    expect(then).not.toHaveBeenCalled();
  });

  it('refuses the change, and says so, where the profiles cannot be read', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    jest.mocked(fetchProfileList).mockRejectedValue(new Error('offline'));

    const then = jest.fn(() => Promise.resolve());
    const drawn = await render(<AnEagerPage then={then} />, { wrapper: CacheScope });

    await userEvent.press(drawn.getByText('make the change'));

    await waitFor(() => {
      expect(alert).toHaveBeenCalledWith(
        say('screens.householdProfiles.theProfilesCouldNotBeRead'),
      );
    });
    expect(then).not.toHaveBeenCalled();
    expect(drawn.queryByText(WHY)).toBeNull();
    alert.mockRestore();
  });

  it('tells the page just before asking for the PIN, so it can put its own sheet away', async () => {
    const onAsking = jest.fn();
    const then = jest.fn(() => Promise.resolve());

    /**
     * A page that puts nothing away of its own, and is told when the PIN is asked for.
     *
     * @returns The page.
     */
    const ATellingPage = () => {
      const { first, sheet } = useOwnersPinFirst();
      const list = useQuery(profileQueries.list());

      return list.data === undefined ? null : (
        <>
          <Text
            onPress={() => {
              first(then, onAsking);
            }}
          >
            make the change
          </Text>
          {sheet}
        </>
      );
    };

    const drawn = await render(<ATellingPage />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByText('make the change'));

    expect(onAsking).toHaveBeenCalled();
    expect(await drawn.findByText(WHY)).toBeTruthy();
  });

  it('forgets the change when the sheet is put away', async () => {
    const then = jest.fn(() => Promise.resolve());
    const drawn = await makeTheChange(then);

    expect(await drawn.findByText(WHY)).toBeTruthy();

    const [close] = drawn.getAllByRole('button', {
      name: say('common.close'),
      includeHiddenElements: true,
    });

    if (close === undefined) {
      throw new Error('There is no way to put the sheet away.');
    }

    await userEvent.press(close);

    await waitFor(() => {
      expect(drawn.queryByText(WHY)).toBeNull();
    });
    expect(then).not.toHaveBeenCalled();
    expect(changeProfiles).not.toHaveBeenCalled();
  });
});
