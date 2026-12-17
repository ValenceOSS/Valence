import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { PreviewCardGroup } from '@ValenceLabs/core/components/PreviewCardGroup/PreviewCardGroup';
import { usePreviewCardGroup } from './usePreviewCardGroup';

describe('usePreviewCardGroup', () => {
  it('reads the group a card sits in', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <PreviewCardGroup delay={150}>{children}</PreviewCardGroup>
    );
    expect(renderHook(() => usePreviewCardGroup(), { wrapper }).result.current?.delay).toBe(150);
  });

  it('gives nothing outside a group', () => {
    expect(renderHook(() => usePreviewCardGroup()).result.current).toBeNull();
  });
});
