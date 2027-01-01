import { act, fireEvent, render } from "@testing-library/react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { Keyboard, Platform, ScrollView, StyleSheet, useColorScheme } from "react-native";
import type { KeyboardEvent, MeasureInWindowOnSuccessCallback } from "react-native";
import { z } from "zod";
import { Words } from "@ValenceMobile/components/Words/Words";
import { CARD_SCROLL } from "@ValenceMobile/components/APageStack/CARD_SCROLL";
import { IS_A_CARD } from "@ValenceMobile/components/APageStack/IS_A_CARD";
import { BackArrow } from "@ValenceMobile/components/BackArrow/BackArrow";
import { RoomForTheKeyboard } from "@ValenceMobile/components/Screen/components/RoomForTheKeyboard/RoomForTheKeyboard";
import { TheTopBar } from "@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar";
import { useWhereTheClockIs } from "@ValenceMobile/hooks/useWhereTheClockIs";
import { Screen } from "@ValenceMobile/components/Screen/Screen";

jest.mock("react-native/Libraries/Utilities/useColorScheme");

jest.mock("@ValenceMobile/hooks/useWhereTheClockIs", () => ({
  useWhereTheClockIs: jest.fn(() => null),
}));

jest.mock("@ValenceMobile/components/BackArrow/BackArrow", () => {
  const { BackArrow: drawn } = jest.requireActual<{ BackArrow: typeof BackArrow }>(
    "@ValenceMobile/components/BackArrow/BackArrow",
  );

  return { BackArrow: jest.fn(drawn) };
});

jest.mock("@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar", () => {
  const { TheTopBar: drawn } = jest.requireActual<{ TheTopBar: typeof TheTopBar }>(
    "@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar",
  );

  return { TheTopBar: jest.fn(drawn) };
});

jest.mock(
  "@ValenceMobile/components/Screen/components/RoomForTheKeyboard/RoomForTheKeyboard",
  () => ({ RoomForTheKeyboard: jest.fn(() => null) }),
);

const PaddedSchema = z.object({ paddingLeft: z.number() });

const ToldWhereSchema = z.custom<MeasureInWindowOnSuccessCallback>(
  (told) => typeof told === "function",
);

const ASIDE = { drawn: <Words>Beside</Words>, wide: 280, apart: 24 };

const CLOCK_TAKES = 120;

const KEYBOARD_UP: KeyboardEvent = {
  duration: 0,
  easing: "keyboard",
  endCoordinates: { screenX: 0, screenY: 500, width: 400, height: 300 },
};

beforeEach(() => {
  jest.mocked(useColorScheme).mockReturnValue("dark");
  jest.mocked(useWhereTheClockIs).mockReturnValue(null);
  jest.mocked(BackArrow).mockClear();
  jest.mocked(TheTopBar).mockClear();
});

describe("Screen", () => {
  it("tells whoever asked only when the page leaves its top or comes back to it", async () => {
    const onScrolled = jest.fn();
    const drawn = await render(
      <Screen scrolls onScrolled={onScrolled}>
        <Words>Long</Words>
      </Screen>,
      { wrapper: CacheScope },
    );
    const scrolledTo = (y: number) => ({ nativeEvent: { contentOffset: { y } } });

    await fireEvent.scroll(drawn.getByText("Long"), scrolledTo(10));
    await fireEvent.scroll(drawn.getByText("Long"), scrolledTo(40));
    await fireEvent.scroll(drawn.getByText("Long"), scrolledTo(0));

    expect(onScrolled.mock.calls).toEqual([[true], [false]]);
  });

  describe("on a card, a finger that drags the page to its top and keeps pulling", () => {
    const pullThenLift = async (heldFor: number) => {
      const card = {
        atTop: jest.fn<void, [boolean]>(),
        pullDown: jest.fn<void, [number]>(),
        letGo: jest.fn<void, [number, number]>(),
      };
      const drawn = await render(
        <CARD_SCROLL.Provider value={card}>
          <Screen scrolls>
            <Words>Long</Words>
          </Screen>
        </CARD_SCROLL.Provider>,
        { wrapper: CacheScope },
      );
      const page = drawn.getByText("Long");
      const finger = (pageY: number, timestamp: number) => ({ nativeEvent: { pageY, timestamp } });

      await fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 100 } } });
      await fireEvent(page, "touchStart", finger(300, 0));
      await fireEvent(page, "scrollBeginDrag");
      await fireEvent(page, "touchMove", finger(350, 20));
      await fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 0 } } });
      await fireEvent(page, "touchMove", finger(450, 60));
      await fireEvent(page, "touchMove", finger(550, 100));
      await fireEvent(page, "touchEnd", finger(550, 100 + heldFor));

      return card;
    };

    it("drags the card with it, and lets go of it as fast as it was moving", async () => {
      const card = await pullThenLift(0);

      expect(card.pullDown).toHaveBeenLastCalledWith(200);
      expect(card.letGo).toHaveBeenCalledWith(200, expect.any(Number));
      expect(card.letGo.mock.calls[0]?.[1]).toBeGreaterThan(1);
    });

    it("lets go of it still once the finger has stopped before lifting", async () => {
      const card = await pullThenLift(500);

      expect(card.letGo).toHaveBeenCalledWith(200, 0);
    });
  });

  it("draws a long run of rows only as they come near the screen, after what is on it", async () => {
    const drawn = await render(
      <Screen
        scrolls
        rows={{
          count: 5_000,
          keyOf: (at) => at.toString(),
          draw: (at) => <Words>{`Row ${at.toString()}`}</Words>,
        }}
        afterRows={<Words>After</Words>}
      >
        <Words>Before</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText("Before")).toBeTruthy();
    expect(drawn.getByText("Row 0")).toBeTruthy();
    expect(drawn.queryByText("Row 4999")).toBeNull();
  });

  it("tells whoever asked when a page of rows leaves its top", async () => {
    const onScrolled = jest.fn();
    const drawn = await render(
      <Screen
        scrolls
        onScrolled={onScrolled}
        rows={{ count: 1, keyOf: () => "one", draw: () => <Words>Row</Words> }}
      >
        <Words>Long</Words>
      </Screen>,
      { wrapper: CacheScope },
    );

    await fireEvent.scroll(drawn.getByText("Long"), { nativeEvent: { contentOffset: { y: 40 } } });

    expect(onScrolled).toHaveBeenCalledWith(true);
  });
  describe("with a column held still down the left", () => {
    const pageLeftWithout = async () => {
      const plain = await render(
        <Screen>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );
      const padded = PaddedSchema.parse(
        StyleSheet.flatten(plain.getByText("On the ground").parent?.props.style),
      );

      await plain.unmount();

      return padded.paddingLeft;
    };

    it("pushes what is on it over by the column and the room between them", async () => {
      const left = await pageLeftWithout();
      const drawn = await render(
        <Screen aside={ASIDE}>
          <Words>On the ground</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText("On the ground").parent).toHaveStyle({
        paddingLeft: left + ASIDE.wide + ASIDE.apart,
      });
    });
  });

  describe("on a folding phone whose clock sits at the right of the top row", () => {
    beforeEach(() => {
      jest.mocked(useWhereTheClockIs).mockReturnValue(CLOCK_TAKES);
    });

    it("puts the way back beside the clock on a page that grows a bar, and names the page there", async () => {
      const drawn = await render(
        <Screen scrolls onBack={jest.fn()} head={<Words>Head</Words>} title="Arrival">
          <Words>Long</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText("Long")).toBeTruthy();
      expect(jest.mocked(BackArrow).mock.lastCall?.[0]).toMatchObject({ isBesideTheClock: true });
      expect(jest.mocked(TheTopBar).mock.lastCall?.[0]).toMatchObject({
        clockTakes: CLOCK_TAKES,
      });
    });

    it("keeps the way back in the corner of a card", async () => {
      const drawn = await render(
        <IS_A_CARD.Provider value>
          <Screen scrolls onBack={jest.fn()} head={<Words>Head</Words>} title="Arrival">
            <Words>Long</Words>
          </Screen>
        </IS_A_CARD.Provider>,
        { wrapper: CacheScope },
      );

      expect(drawn.getByText("Long")).toBeTruthy();
      expect(jest.mocked(BackArrow).mock.lastCall?.[0]).toMatchObject({ isBesideTheClock: false });
      expect(jest.mocked(TheTopBar).mock.lastCall?.[0]).toMatchObject({ clockTakes: null });
    });
  });

  describe("when the keyboard comes up", () => {
    const was = Platform.OS;

    beforeEach(() => {
      jest.mocked(RoomForTheKeyboard).mockClear();
    });

    afterEach(() => {
      Platform.OS = was;
      jest.restoreAllMocks();
    });

    it("gives the page as much room on Android as the keyboard covers, until it goes", async () => {
      Platform.OS = "android";

      const listening = jest.spyOn(Keyboard, "addListener");
      const heardOn = (event: string) =>
        listening.mock.calls.find(([listenedFor]) => listenedFor === event)?.[1];

      jest.spyOn(ScrollView.prototype, "measureInWindow").mockImplementation((told) => {
        ToldWhereSchema.parse(told)(0, 0, 400, 800);
      });

      await render(
        <Screen scrolls centres>
          <Words>Password</Words>
        </Screen>,
        { wrapper: CacheScope },
      );
      await act(() => {
        heardOn("keyboardDidShow")?.(KEYBOARD_UP);
      });

      expect(jest.mocked(RoomForTheKeyboard).mock.lastCall?.[0]).toMatchObject({
        tall: 300,
        isEasedIn: true,
      });

      await act(() => {
        heardOn("keyboardDidHide")?.(KEYBOARD_UP);
      });

      expect(jest.mocked(RoomForTheKeyboard).mock.lastCall?.[0]).toMatchObject({ tall: 0 });
    });

    it("leaves an iPhone to make its own", async () => {
      await render(
        <Screen scrolls>
          <Words>Password</Words>
        </Screen>,
        { wrapper: CacheScope },
      );

      expect(RoomForTheKeyboard).not.toHaveBeenCalled();
    });
  });
});
