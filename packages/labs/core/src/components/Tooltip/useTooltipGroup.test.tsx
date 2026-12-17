import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import { useTooltipGroup } from './useTooltipGroup';

describe('useTooltipGroup', () => {
  it('reads the group a tooltip sits in', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TooltipGroup>{children}</TooltipGroup>
    );
    expect(renderHook(() => useTooltipGroup(), { wrapper }).result.current).not.toBeNull();
  });

  it('gives nothing outside a group', () => {
    expect(renderHook(() => useTooltipGroup()).result.current).toBeNull();
  });
});
