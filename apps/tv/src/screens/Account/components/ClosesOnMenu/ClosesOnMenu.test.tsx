import { BackHandler, TVEventControl } from 'react-native';
import { render } from '@testing-library/react-native';
import { menuKeyClaims } from '@ValenceTv/navigation/menuKeyClaims';
import { ClosesOnMenu } from '@ValenceTv/screens/Account/components/ClosesOnMenu/ClosesOnMenu';

const PRESS = { type: 'hardwareBackPress', timeStamp: 0 };

const theRemote = () => {
  const held: { press: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
    press: null,
  };

  jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
  const removed = jest.fn();
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    held.press = handler;

    return { remove: removed };
  });

  return { held, removed };
};

beforeEach(() => {
  menuKeyClaims.isScreenHolding = false;
  menuKeyClaims.overlays = 0;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ClosesOnMenu', () => {
  it('closes what is open on Menu, drawing nothing itself', async () => {
    const remote = theRemote();
    const onClose = jest.fn();
    const drawn = await render(<ClosesOnMenu onClose={onClose} />);

    expect(drawn.toJSON()).toBeNull();
    expect(remote.held.press?.(PRESS)).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('lets Menu go once it is no longer drawn', async () => {
    const remote = theRemote();
    const drawn = await render(<ClosesOnMenu onClose={jest.fn()} />);

    await drawn.unmount();

    expect(remote.removed).toHaveBeenCalledTimes(1);
    expect(menuKeyClaims.overlays).toBe(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ClosesOnMenu.displayName).toBe('ClosesOnMenu');
  });
});
