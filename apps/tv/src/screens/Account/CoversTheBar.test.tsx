import { useContext } from 'react';
import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react-native';
import { CoversTheBar } from '@ValenceTv/screens/Account/CoversTheBar';

describe('CoversTheBar', () => {
  it('tells nobody where no account is listening', async () => {
    const { result } = await renderHook(() => useContext(CoversTheBar));

    expect(() => {
      result.current(true);
    }).not.toThrow();
  });

  it('tells the account when a list covers the bar', async () => {
    const covers = jest.fn();
    const { result } = await renderHook(() => useContext(CoversTheBar), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <CoversTheBar value={covers}>{children}</CoversTheBar>
      ),
    });

    result.current(true);

    expect(covers).toHaveBeenCalledWith(true);
  });
});
