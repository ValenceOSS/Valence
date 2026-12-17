import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { Tabs } from './Tabs';
import { useTabListLook } from './useTabListLook';

describe('useTabListLook', () => {
  it('reads the look of the list', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Tabs>
        <TabList label="Library" look="underline">
          {children}
        </TabList>
      </Tabs>
    );
    expect(renderHook(() => useTabListLook(), { wrapper }).result.current).toBe('underline');
  });

  it('is segmented outside a list', () => {
    expect(renderHook(() => useTabListLook()).result.current).toBe('segmented');
  });
});
