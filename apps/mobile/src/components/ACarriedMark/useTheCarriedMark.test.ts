import { createElement } from 'react';
import { renderHook } from '@testing-library/react-native';
import { THE_MARKS_PLACE } from '@ValenceMobile/components/ACarriedMark/THE_MARKS_PLACE';
import { useTheCarriedMark } from './useTheCarriedMark';
import type { ReactNode } from 'react';
import type { TheMarksWay } from '@ValenceMobile/components/ACarriedMark/THE_MARKS_PLACE.types';

const PLACE = { x: 10, y: 20, width: 40, height: 40 };

const wayThatLands = (): TheMarksWay => ({
  hasShown: () => true,
  markShown: jest.fn(),
  leave: jest.fn(),
  land: jest.fn(() => false),
  letGo: jest.fn(),
  flyWith: jest.fn(),
  hold: jest.fn(),
  release: jest.fn(),
});

const placedOn = (way: TheMarksWay) => {
  const Around = ({ children }: { children: ReactNode }) =>
    createElement(THE_MARKS_PLACE.Provider, { value: way }, children);

  return Around;
};

describe('useTheCarriedMark', () => {
  it('keeps the mark unseen until it has landed', async () => {
    const { result } = await renderHook(() => useTheCarriedMark());

    expect(JSON.stringify(result.current.shown)).toBe('0');
    expect(result.current.placed.current).toBeNull();
  });

  it('takes the mark up only once it stops waiting', async () => {
    const way = wayThatLands();
    const { result, rerender } = await renderHook(
      ({ isWaiting }: { isWaiting: boolean }) => useTheCarriedMark(true, isWaiting),
      { initialProps: { isWaiting: true }, wrapper: placedOn(way) },
    );

    const measured = {
      getBoundingClientRect: () => PLACE,
    };

    Object.defineProperty(result.current.placed, 'current', { value: measured, writable: true });
    await rerender({ isWaiting: true });

    expect(way.land).not.toHaveBeenCalled();

    await rerender({ isWaiting: false });

    expect(way.land).toHaveBeenCalledWith(PLACE, expect.any(Function));
  });
});
