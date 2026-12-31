import { renderHook } from "@testing-library/react-native";
import { useAnimatedRef } from "react-native-reanimated";
import type { AnimatedRef } from "react-native-reanimated";
import { faceTag } from "@ValenceMobile/carrying/faceTag";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { whereIs } from "@ValenceMobile/carrying/whereIs";
import { makeTheCarried } from "@ValenceMobile/carrying/makeTheCarried";
import type { ACarriedPlace, TheCarried } from "@ValenceMobile/carrying/makeTheCarried.types";

jest.mock("@ValenceMobile/carrying/whereIs", () => ({
  whereIs: jest.fn(() => ({ x: 20, y: 100, width: 80, height: 80 })),
}));

const SPOT = { x: 20, y: 100, width: 80, height: 80 };

/**
 * A reference to somewhere on screen, for a place to stand at.
 *
 * @returns The reference.
 */
const aSpot = async (): Promise<AnimatedRef> =>
  (await renderHook(() => useAnimatedRef())).result.current;

/**
 * A place on screen ready to show Valence's mark, with whatever is changed.
 *
 * @param at - Where it is.
 * @param change - What is different about it.
 * @returns The place.
 */
const aPlace = (at: AnimatedRef, change: Partial<ACarriedPlace> = {}): ACarriedPlace => ({
  tag: MARK_TAG,
  at,
  draws: () => null,
  adds: null,
  isReady: true,
  isDrawn: true,
  ...change,
});

/**
 * The number of the flight carrying a thing, or nought where none is.
 *
 * @param carried - The keeper.
 * @param tag - What is carried.
 * @returns The flight's number.
 */
const flightOf = (carried: TheCarried, tag = MARK_TAG): number =>
  carried.now().flights.get(tag)?.id ?? 0;

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ["queueMicrotask"] });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("makeTheCarried", () => {
  it("names each place on screen apart", () => {
    const carried = makeTheCarried(jest.fn());

    expect(carried.nameAPlace()).toBe(1);
    expect(carried.nameAPlace()).toBe(2);
  });

  it("shows a thing in the first place ready for it, and keeps it there as others join", async () => {
    const at = await aSpot();
    const tell = jest.fn();
    const carried = makeTheCarried(tell);

    carried.join(1, aPlace(at));
    carried.join(2, aPlace(at));

    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
    expect(tell).toHaveBeenCalledWith("shown", { tag: MARK_TAG, place: 1 });
  });

  it("hands a thing to the newest place ready for it once the place showing it goes", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.join(2, aPlace(at));
    carried.join(3, aPlace(at));
    carried.leave(1);

    expect(carried.now().holders.get(MARK_TAG)).toBe(3);
  });

  it("shows nothing in a place until it is ready for it", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at, { isReady: false }));

    expect(carried.now().holders.has(MARK_TAG)).toBe(false);

    carried.ready(1, true);

    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
  });

  it("lifts a thing from where its place is on screen, hiding it there", async () => {
    const at = await aSpot();
    const layer = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.layerIs(layer);
    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);

    expect(whereIs).toHaveBeenCalledWith(at, layer);
    expect(carried.now().holders.has(MARK_TAG)).toBe(false);
    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({
      tag: MARK_TAG,
      from: SPOT,
      leftFrom: 1,
      to: null,
      isLetGo: false,
    });
  });

  it("leaves a thing where it is when its place cannot be found on screen", async () => {
    const at = await aSpot();
    const tell = jest.fn();
    const carried = makeTheCarried(tell);

    jest.mocked(whereIs).mockReturnValueOnce(null);
    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);

    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
    expect(carried.now().flights.size).toBe(0);
    expect(tell).toHaveBeenCalledWith("notLifted", { tag: MARK_TAG, place: 1 });
  });

  it("flies a thing to the newest place ready for it, and gives it over once it arrives", async () => {
    const at = await aSpot();
    const tell = jest.fn();
    const carried = makeTheCarried(tell);

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at));

    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({ to: 2, wasHeaded: true });

    carried.arrived(flightOf(carried), 2);

    expect(carried.now().holders.get(MARK_TAG)).toBe(2);
    expect(carried.now().flights.size).toBe(0);
    expect(tell).toHaveBeenCalledWith(
      "handedBack",
      expect.objectContaining({ tag: MARK_TAG, to: 2, why: "arrived" }),
    );
  });

  it("waits for the pictures of the place it lands on to be drawn before giving it over", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at, { isDrawn: false }));
    carried.arrived(flightOf(carried), 2);

    expect(carried.now().holders.has(MARK_TAG)).toBe(false);
    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({ isLanding: true });

    carried.drawn(2, true);

    expect(carried.now().holders.get(MARK_TAG)).toBe(2);
  });

  it("gives it over anyway once the pictures of the place take too long", async () => {
    const at = await aSpot();
    const tell = jest.fn();
    const carried = makeTheCarried(tell);

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at, { isDrawn: false }));
    carried.arrived(flightOf(carried), 2);
    jest.advanceTimersByTime(1000);

    expect(carried.now().holders.get(MARK_TAG)).toBe(2);
    expect(tell).toHaveBeenCalledWith(
      "handedBack",
      expect.objectContaining({ why: "notDrawnInTime" }),
    );
  });

  it("gives it over after a while even where it is never said to have arrived", async () => {
    const at = await aSpot();
    const tell = jest.fn();
    const carried = makeTheCarried(tell);

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at));
    jest.advanceTimersByTime(2499);

    expect(carried.now().holders.has(MARK_TAG)).toBe(false);

    jest.advanceTimersByTime(1);

    expect(carried.now().holders.get(MARK_TAG)).toBe(2);
    expect(tell).toHaveBeenCalledWith("handedBack", expect.objectContaining({ why: "tooLong" }));
  });

  it("lets go of Valence’s mark three seconds after it was lifted where no place takes it", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    jest.advanceTimersByTime(2999);

    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({ isLetGo: false });

    jest.advanceTimersByTime(1);

    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({ isLetGo: true });
  });

  it("waits four seconds for a place to take a face before letting go of it", async () => {
    const at = await aSpot();
    const face = faceTag("profile-1");
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at, { tag: face }));
    carried.carry([face]);
    jest.advanceTimersByTime(3999);

    expect(carried.now().flights.get(face)).toMatchObject({ isLetGo: false });

    jest.advanceTimersByTime(1);

    expect(carried.now().flights.get(face)).toMatchObject({ isLetGo: true });
  });

  it("lets go of a thing when asked, and shows it in its place again once the copy has gone", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.letGo(MARK_TAG);

    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({ isLetGo: true });

    carried.gone(flightOf(carried));

    expect(carried.now().flights.size).toBe(0);
    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
  });

  it("drops a thing whose place goes with nowhere else for it, showing it where it was", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at));
    carried.leave(2);
    await Promise.resolve();

    expect(carried.now().flights.size).toBe(0);
    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
  });

  it("carries a thing still on its way on, away from the place it was headed for", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());

    carried.join(1, aPlace(at));
    carried.carry([MARK_TAG]);
    carried.join(2, aPlace(at));

    const flight = flightOf(carried);

    carried.carry([MARK_TAG]);

    expect(carried.now().flights.get(MARK_TAG)).toMatchObject({
      id: flight,
      leftFrom: 2,
      to: 1,
    });

    carried.arrived(flight, 2);

    expect(carried.now().holders.has(MARK_TAG)).toBe(false);

    carried.arrived(flight, 1);

    expect(carried.now().holders.get(MARK_TAG)).toBe(1);
  });

  it("tells whoever listens of every change, until they stop listening", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());
    const told = jest.fn();
    const stop = carried.listen(told);

    carried.join(1, aPlace(at));

    expect(told).toHaveBeenCalledTimes(1);

    stop();
    carried.join(2, aPlace(at));

    expect(told).toHaveBeenCalledTimes(1);
  });

  it("keeps the latest drawing of each thing after its places go", async () => {
    const at = await aSpot();
    const carried = makeTheCarried(jest.fn());
    const redrawn = () => null;

    carried.join(1, aPlace(at));
    carried.redraw(1, { draws: redrawn, adds: null });
    carried.leave(1);

    expect(carried.kept().get(MARK_TAG)).toBe(redrawn);
  });
});
