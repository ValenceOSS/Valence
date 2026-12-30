import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ListRowAnswerContext } from './ListRowAnswerContext';
import { useRowSize } from './useRowSize';

const inARow = ({ children }: { children: ReactNode }) => (
  <ListRowAnswerContext value>{children}</ListRowAnswerContext>
);

describe('useRowSize', () => {
  it('keeps the size asked for outside a row', () => {
    expect(renderHook(() => useRowSize('sm')).result.current).toBe('sm');
  });

  it('stands a small control in a row at the medium size', () => {
    expect(renderHook(() => useRowSize('sm'), { wrapper: inARow }).result.current).toBe('md');
  });

  it('leaves the smallest and the largest as they are in a row', () => {
    expect(renderHook(() => useRowSize('xs'), { wrapper: inARow }).result.current).toBe('xs');
    expect(renderHook(() => useRowSize('lg'), { wrapper: inARow }).result.current).toBe('lg');
  });
});
