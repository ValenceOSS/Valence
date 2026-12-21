import { renderHook } from '@testing-library/react-native';
import { useHeroShape } from '@ValenceMobile/hooks/useHeroShape';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('useHeroShape', () => {
  it('draws a card taller than it is wide on a phone held upright', async () => {
    holdAWindowOf(393, 852);

    const { result } = await renderHook(() => useHeroShape());

    expect(result.current.tallness).toBe(1.3);
    expect(result.current.highest).toBeCloseTo(852 * 0.58);
    expect(result.current.isAPhoneUpright).toBe(true);
  });

  it('draws a card nearer square, a little higher, on a screen nearer square', async () => {
    holdAWindowOf(669, 871);

    const { result } = await renderHook(() => useHeroShape());

    expect(result.current.tallness).toBe(1.15);
    expect(result.current.highest).toBeCloseTo(871 * 0.62);
    expect(result.current.isAPhoneUpright).toBe(false);
  });

  it('draws a card wider than it is tall on a screen held on its side', async () => {
    holdAWindowOf(852, 393);

    const { result } = await renderHook(() => useHeroShape());

    expect(result.current.tallness).toBe(0.62);
    expect(result.current.highest).toBeCloseTo(393 * 0.58);
    expect(result.current.isAPhoneUpright).toBe(false);
  });
});
