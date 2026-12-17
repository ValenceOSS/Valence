import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ToggleGroup } from './ToggleGroup';
import { useToggleGroup } from './useToggleGroup';

describe('useToggleGroup', () => {
  it('reads the group a toggle sits in', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ToggleGroup label="View" size="sm">
        {children}
      </ToggleGroup>
    );
    expect(renderHook(() => useToggleGroup(), { wrapper }).result.current).not.toBeNull();
  });

  it('gives nothing outside a group', () => {
    expect(renderHook(() => useToggleGroup()).result.current).toBeNull();
  });
});
