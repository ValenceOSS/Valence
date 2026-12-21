import { BackHandler, Text, TVEventControl } from 'react-native';
import { render } from '@testing-library/react-native';
import { menuKeyClaims } from '@ValenceTv/navigation/menuKeyClaims';
import { AccountPane } from '@ValenceTv/screens/Account/components/AccountPane/AccountPane';
import { CoversTheBar } from '@ValenceTv/screens/Account/CoversTheBar';
import { HoldsThePane } from '@ValenceTv/screens/Account/HoldsThePane';
import { ShowsThePane } from '@ValenceTv/screens/Account/ShowsThePane';

const PRESS = { type: 'hardwareBackPress', timeStamp: 0 };

const theRemote = () => {
  const held: { press: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
    press: null,
  };

  jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    held.press = handler;

    return { remove: jest.fn() };
  });

  return held;
};

type Told = {
  list?: string | null;
  onCloseList?: () => void;
  covers?: (isCovering: boolean) => void;
  holds?: (pane: object | null) => void;
};

const drawPane = (told: Told = {}) => (
  <CoversTheBar value={told.covers ?? jest.fn()}>
    <HoldsThePane value={told.holds ?? jest.fn()}>
      <AccountPane
        title="Playback"
        list={told.list === undefined || told.list === null ? null : <Text>{told.list}</Text>}
        {...(told.onCloseList === undefined ? {} : { onCloseList: told.onCloseList })}
      >
        <Text>Skip intros</Text>
      </AccountPane>
    </HoldsThePane>
  </CoversTheBar>
);

beforeEach(() => {
  menuKeyClaims.isScreenHolding = false;
  menuKeyClaims.overlays = 0;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AccountPane', () => {
  it('names the page above what is on it', async () => {
    const drawn = await render(drawPane());

    expect(drawn.getByText('Playback')).toBeTruthy();
    expect(drawn.getByText('Skip intros')).toBeTruthy();
  });

  it('hands the account the pane, for the remote to be sent into', async () => {
    const holds = jest.fn();

    await render(drawPane({ holds }));

    expect(holds).toHaveBeenCalledWith(expect.anything());
  });

  it('leaves the bar alone and Menu to the account while no list is open', async () => {
    const held = theRemote();
    const covers = jest.fn();

    await render(drawPane({ covers, onCloseList: jest.fn() }));

    expect(covers).not.toHaveBeenCalled();
    expect(held.press).toBeNull();
  });

  it('dims the bar while a list is open over it, and lights it again once the list goes', async () => {
    theRemote();
    const covers = jest.fn();
    const drawn = await render(drawPane({ covers, list: 'English', onCloseList: jest.fn() }));

    expect(drawn.getByText('English')).toBeTruthy();
    expect(covers).toHaveBeenLastCalledWith(true);

    await drawn.rerender(drawPane({ covers, list: null, onCloseList: jest.fn() }));

    expect(drawn.queryByText('English')).toBeNull();
    expect(covers).toHaveBeenLastCalledWith(false);
  });

  it('closes an open list on Menu', async () => {
    const held = theRemote();
    const onCloseList = jest.fn();

    await render(drawPane({ list: 'English', onCloseList }));

    expect(held.press?.(PRESS)).toBe(true);
    expect(onCloseList).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountPane.displayName).toBe('AccountPane');
  });

  it('closes a list it has open once the page goes out of sight', async () => {
    theRemote();

    const onCloseList = jest.fn();

    await render(
      <ShowsThePane value={false}>{drawPane({ list: 'Off', onCloseList })}</ShowsThePane>,
    );

    expect(onCloseList).toHaveBeenCalled();
  });
});
