import { renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBesideTheTabs } from '@ValenceMobile/hooks/useBesideTheTabs';
import { hasLiquidGlass } from '@ValenceMobile/platform/hasLiquidGlass';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: jest.fn() }));

jest.mock('@ValenceMobile/platform/hasLiquidGlass', () => ({
  hasLiquidGlass: jest.fn(() => false),
}));

const was = Platform.OS;

beforeEach(() => {
  Platform.OS = 'ios';
  holdAWindowOf(1366, 1024);
  jest.mocked(useSafeAreaInsets).mockReset().mockReturnValue({
    top: 24,
    bottom: 20,
    left: 0,
    right: 0,
  });
  jest.mocked(hasLiquidGlass).mockReset().mockReturnValue(false);
});

afterEach(() => {
  Platform.OS = was;
  jest.restoreAllMocks();
});

describe('useBesideTheTabs', () => {
  it('puts nothing beside the system’s own tab bar on an iPad without liquid glass', async () => {
    const { result } = await renderHook(() => useBesideTheTabs());

    expect(result.current).toBeNull();
  });

  it('puts the player beside the floating tabs on an iPad with liquid glass', async () => {
    jest.mocked(hasLiquidGlass).mockReturnValue(true);

    const { result } = await renderHook(() => useBesideTheTabs());

    expect(result.current).toEqual({ playerFrom: 61, playerWide: 400, middle: 41 });
  });

  it('puts the player beside the tabs on an Android tablet, which always float', async () => {
    Platform.OS = 'android';

    const { result } = await renderHook(() => useBesideTheTabs());

    expect(result.current).toEqual({ playerFrom: 61, playerWide: 400, middle: 41 });
    expect(hasLiquidGlass).not.toHaveBeenCalled();
  });

  it('goes by what is kept clear at the foot of the screen', async () => {
    jest.mocked(hasLiquidGlass).mockReturnValue(true);
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 24, bottom: 50, left: 0, right: 0 });

    const { result } = await renderHook(() => useBesideTheTabs());

    expect(result.current?.middle).toBe(63);
  });

  it('puts nothing beside the tabs on a screen too narrow for both', async () => {
    jest.mocked(hasLiquidGlass).mockReturnValue(true);
    holdAWindowOf(1024, 1366);

    const { result } = await renderHook(() => useBesideTheTabs());

    expect(result.current).toBeNull();
  });
});
