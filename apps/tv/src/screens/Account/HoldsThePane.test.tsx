import { useContext } from 'react';
import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react-native';
import { HoldsThePane } from '@ValenceTv/screens/Account/HoldsThePane';

describe('HoldsThePane', () => {
  it('keeps nothing where no account is listening', async () => {
    const { result } = await renderHook(() => useContext(HoldsThePane));

    expect(() => {
      result.current(null);
    }).not.toThrow();
  });

  it('hands the account the pane a page is drawn in', async () => {
    const holds = jest.fn();
    const { result } = await renderHook(() => useContext(HoldsThePane), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <HoldsThePane value={holds}>{children}</HoldsThePane>
      ),
    });

    result.current(null);

    expect(holds).toHaveBeenCalledWith(null);
  });
});
