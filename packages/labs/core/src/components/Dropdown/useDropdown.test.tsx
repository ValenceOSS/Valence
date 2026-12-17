import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { useDropdown } from './useDropdown';

describe('useDropdown', () => {
  it('reads the dropdown it sits in', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DropdownRoot defaultOpen>{children}</DropdownRoot>
    );
    const { result } = renderHook(() => useDropdown(), { wrapper });
    expect(result.current.open).toBe(true);
  });

  it('fails outside a dropdown', () => {
    expect(() => renderHook(() => useDropdown())).toThrow(
      'Dropdown parts must sit inside DropdownRoot',
    );
  });
});
