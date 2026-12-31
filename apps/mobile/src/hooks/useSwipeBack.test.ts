import { renderHook, waitFor } from "@testing-library/react-native";
import { useSwipeBack } from "@ValenceMobile/hooks/useSwipeBack";

type ATouch = { x: number; y: number };

type AGestureEvent = { translationX: number; velocityX: number; canceled: boolean };

type ARecordedSwipe = {
  testID: string;
  onTouchesDown: (event: {
    handlerTag: number;
    changedTouches: ATouch[];
    allTouches: ATouch[];
  }) => void;
  onTouchesMove: (event: { handlerTag: number; allTouches: ATouch[] }) => void;
  onUpdate: (event: AGestureEvent) => void;
  onDeactivate: (event: AGestureEvent) => void;
};

let mockSwipe: ARecordedSwipe | null = null;

const mockActivate = jest.fn();

const mockFail = jest.fn();

jest.mock("react-native-gesture-handler", () => ({
  GestureStateManager: {
    activate: (handlerTag: number) => {
      mockActivate(handlerTag);
    },
    fail: (handlerTag: number) => {
      mockFail(handlerTag);
    },
  },
  usePanGesture: (config: ARecordedSwipe) => {
    mockSwipe = config;

    return config;
  },
}));

const WIDE = 400;

const LET_GO: AGestureEvent = { translationX: 0, velocityX: 0, canceled: false };

/**
 * The swipe as the hook last set it up.
 *
 * @returns The swipe.
 */
const theSwipe = (): ARecordedSwipe => {
  if (mockSwipe === null) {
    throw new Error("No swipe was set up.");
  }

  return mockSwipe;
};

/**
 * Puts a finger down and moves it.
 *
 * @param from - Where it went down.
 * @param to - Where it moved to.
 */
const drag = (from: ATouch, to: ATouch) => {
  theSwipe().onTouchesDown({ handlerTag: 1, changedTouches: [from], allTouches: [from] });
  theSwipe().onTouchesMove({ handlerTag: 1, allTouches: [to] });
};

beforeEach(() => {
  mockSwipe = null;
  mockActivate.mockClear();
  mockFail.mockClear();
});

describe("useSwipeBack", () => {
  it("takes a swipe to the right that starts at the left edge", async () => {
    await renderHook(() => useSwipeBack(true, WIDE, jest.fn()));

    drag({ x: 10, y: 300 }, { x: 30, y: 302 });

    expect(mockActivate).toHaveBeenCalledWith(1);
  });

  it("leaves a swipe that starts away from the left edge to what is under it", async () => {
    await renderHook(() => useSwipeBack(true, WIDE, jest.fn()));

    drag({ x: 120, y: 300 }, { x: 200, y: 302 });

    expect(mockFail).toHaveBeenCalledWith(1);
    expect(mockActivate).not.toHaveBeenCalled();
  });

  it("leaves a swipe that goes more up or down than across", async () => {
    await renderHook(() => useSwipeBack(true, WIDE, jest.fn()));

    drag({ x: 10, y: 300 }, { x: 22, y: 340 });

    expect(mockActivate).not.toHaveBeenCalled();
  });

  it("goes from where the first finger went down, whatever lands after it", async () => {
    await renderHook(() => useSwipeBack(true, WIDE, jest.fn()));

    const first = { x: 10, y: 300 };
    const second = { x: 200, y: 400 };

    theSwipe().onTouchesDown({ handlerTag: 1, changedTouches: [first], allTouches: [first] });
    theSwipe().onTouchesDown({
      handlerTag: 1,
      changedTouches: [second],
      allTouches: [first, second],
    });
    theSwipe().onTouchesMove({ handlerTag: 1, allTouches: [{ x: 30, y: 302 }, second] });

    expect(mockFail).not.toHaveBeenCalled();
    expect(mockActivate).toHaveBeenCalledWith(1);
  });

  it("takes no swipe where there is nowhere to go back to", async () => {
    await renderHook(() => useSwipeBack(false, WIDE, jest.fn()));

    drag({ x: 10, y: 300 }, { x: 30, y: 302 });

    expect(mockFail).toHaveBeenCalledWith(1);
  });

  it("follows the finger, never to the left of where it started", async () => {
    const { result } = await renderHook(() => useSwipeBack(true, WIDE, jest.fn()));

    theSwipe().onUpdate({ ...LET_GO, translationX: 120 });

    expect(result.current.pulled.get()).toBe(120);

    theSwipe().onUpdate({ ...LET_GO, translationX: -40 });

    expect(result.current.pulled.get()).toBe(0);
  });

  it("goes back once pulled far enough, carrying on off as it does", async () => {
    const onBack = jest.fn();
    const { result } = await renderHook(() => useSwipeBack(true, WIDE, onBack));

    theSwipe().onUpdate({ ...LET_GO, translationX: 200 });
    theSwipe().onDeactivate({ ...LET_GO, translationX: 200 });

    await waitFor(() => {
      expect(onBack).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(result.current.pulled.get()).toBe(WIDE);
    });
  });

  it("goes back when flicked, however short the way", async () => {
    const onBack = jest.fn();

    await renderHook(() => useSwipeBack(true, WIDE, onBack));

    theSwipe().onUpdate({ ...LET_GO, translationX: 40 });
    theSwipe().onDeactivate({ ...LET_GO, translationX: 40, velocityX: 900 });

    await waitFor(() => {
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  it("springs home when let go before it has gone far enough", async () => {
    const onBack = jest.fn();
    const { result } = await renderHook(() => useSwipeBack(true, WIDE, onBack));

    theSwipe().onUpdate({ ...LET_GO, translationX: 60 });
    theSwipe().onDeactivate({ ...LET_GO, translationX: 60 });

    await waitFor(() => {
      expect(result.current.pulled.get()).toBe(0);
    });
    expect(onBack).not.toHaveBeenCalled();
  });

  it("springs home when the swipe is taken over by something else", async () => {
    const onBack = jest.fn();

    await renderHook(() => useSwipeBack(true, WIDE, onBack));

    theSwipe().onUpdate({ ...LET_GO, translationX: 300 });
    theSwipe().onDeactivate({ ...LET_GO, translationX: 300, canceled: true });

    expect(onBack).not.toHaveBeenCalled();
  });

  it("does not go back once something else has gone back first", async () => {
    const onBack = jest.fn();
    const { result, rerender } = await renderHook(
      ({ isOn }: { isOn: boolean }) => useSwipeBack(isOn, WIDE, onBack),
      { initialProps: { isOn: true } },
    );

    theSwipe().onUpdate({ ...LET_GO, translationX: 200 });
    await rerender({ isOn: false });
    theSwipe().onDeactivate({ ...LET_GO, translationX: 200 });

    await waitFor(() => {
      expect(result.current.pulled.get()).toBe(WIDE);
    });
    await new Promise(setImmediate);

    expect(onBack).not.toHaveBeenCalled();
  });
});
