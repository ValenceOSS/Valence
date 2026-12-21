import { renderHook } from '@testing-library/react-native';
import { useContext } from 'react';
import { CARRIED_SCALE } from './CARRIED_SCALE';

describe('CARRIED_SCALE', () => {
  it('stretches nothing drawn outside a copy being carried', async () => {
    const { result } = await renderHook(() => useContext(CARRIED_SCALE));

    expect(result.current).toBeNull();
  });
});
