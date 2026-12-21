import { useContext } from 'react';
import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react-native';
import { ShowsThePane } from '@ValenceTv/screens/Account/ShowsThePane';

describe('ShowsThePane', () => {
  it('takes a page to be showing where nothing says otherwise', async () => {
    const { result } = await renderHook(() => useContext(ShowsThePane));

    expect(result.current).toBe(true);
  });

  it('says a page is out of sight where its account says so', async () => {
    const { result } = await renderHook(() => useContext(ShowsThePane), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ShowsThePane value={false}>{children}</ShowsThePane>
      ),
    });

    expect(result.current).toBe(false);
  });
});
