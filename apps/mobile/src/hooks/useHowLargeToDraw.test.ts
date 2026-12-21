import { renderHook } from '@testing-library/react-native';
import { useHowLargeToDraw } from '@ValenceMobile/hooks/useHowLargeToDraw';

describe('useHowLargeToDraw', () => {
  it('draws a phone at a phone’s own sizes', async () => {
    const { result } = await renderHook(() => useHowLargeToDraw());

    expect(result.current).toBe(1);
  });
});
