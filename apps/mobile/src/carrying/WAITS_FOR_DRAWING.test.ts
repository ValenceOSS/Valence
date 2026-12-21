import { renderHook } from '@testing-library/react-native';
import { useContext } from 'react';
import { WAITS_FOR_DRAWING } from './WAITS_FOR_DRAWING';

describe('WAITS_FOR_DRAWING', () => {
  it('waits for nothing outside a carried thing', async () => {
    const { result } = await renderHook(() => useContext(WAITS_FOR_DRAWING));

    expect(result.current).toBeNull();
  });
});
