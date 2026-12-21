import { renderHook } from '@testing-library/react-native';
import { useIsShortScreen } from '@ValenceMobile/hooks/useIsShortScreen';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('useIsShortScreen', () => {
  it('is short on a small iPhone', async () => {
    holdAWindowOf(375, 667);

    const { result } = await renderHook(() => useIsShortScreen());

    expect(result.current).toBe(true);
  });

  it('is not short on a phone tall enough for a page at its full size', async () => {
    holdAWindowOf(393, 852);

    const { result } = await renderHook(() => useIsShortScreen());

    expect(result.current).toBe(false);
  });
});
