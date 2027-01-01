import { act, render } from "@testing-library/react-native";
import { RoomForTheKeyboard } from "@ValenceMobile/components/Screen/components/RoomForTheKeyboard/RoomForTheKeyboard";

const COVERED = 300;

const A_FRAME_OR_TWO = 50;

const LONG_ENOUGH = 400;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

/**
 * Lets some time go by.
 *
 * @param forMs - How long.
 */
const wait = async (forMs: number) => {
  await act(() => {
    jest.advanceTimersByTime(forMs);
  });
};

describe("RoomForTheKeyboard", () => {
  it("makes room at once on a page that is scrolled clear of the keys, then says so", async () => {
    const onMade = jest.fn();

    await render(
      <RoomForTheKeyboard tall={COVERED} isEasedIn={false} isAfterAGap={false} onMade={onMade} />,
    );
    await wait(A_FRAME_OR_TWO);

    expect(onMade).toHaveBeenCalledTimes(1);
  });

  it("makes room as the keyboard comes on a page that is centred, and says so once it has", async () => {
    const onMade = jest.fn();

    await render(<RoomForTheKeyboard tall={COVERED} isEasedIn isAfterAGap onMade={onMade} />);
    await wait(A_FRAME_OR_TWO);

    expect(onMade).not.toHaveBeenCalled();

    await wait(LONG_ENOUGH);

    expect(onMade).toHaveBeenCalledTimes(1);
  });

  it("says nothing as the room goes again", async () => {
    const onMade = jest.fn();
    const drawn = await render(
      <RoomForTheKeyboard tall={COVERED} isEasedIn isAfterAGap onMade={onMade} />,
    );

    await wait(LONG_ENOUGH);
    await drawn.rerender(<RoomForTheKeyboard tall={0} isEasedIn isAfterAGap onMade={onMade} />);
    await wait(LONG_ENOUGH);

    expect(onMade).toHaveBeenCalledTimes(1);
  });
});
