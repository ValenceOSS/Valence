import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { RadioGroup } from './RadioGroup';
import { useRadioLook } from './useRadioLook';

describe('useRadioLook', () => {
  it('reads the look of the group', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RadioGroup label="Quality" look="tiles">
        {children}
      </RadioGroup>
    );
    expect(renderHook(() => useRadioLook(), { wrapper }).result.current).toBe('tiles');
  });

  it('is plain outside a group', () => {
    expect(renderHook(() => useRadioLook()).result.current).toBe('plain');
  });
});
