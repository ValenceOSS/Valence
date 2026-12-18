import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { InputGroup } from './InputGroup';
import { useInputGroup } from './useInputGroup';

describe('useInputGroup', () => {
  it('reads the size the group sets', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <InputGroup size="lg">{children}</InputGroup>
    );
    const { result } = renderHook(() => useInputGroup(), { wrapper });
    expect(result.current?.size).toBe('lg');
  });

  it('gives nothing outside a group', () => {
    expect(renderHook(() => useInputGroup()).result.current).toBeNull();
  });
});
