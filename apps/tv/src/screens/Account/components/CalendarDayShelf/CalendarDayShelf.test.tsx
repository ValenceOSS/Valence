import type { ReactElement } from "react";
import { render } from "@testing-library/react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aCalendarEntry } from "@ValenceClient/testing/aCalendarEntry";
import { CalendarDayShelf } from "@ValenceTv/screens/Account/components/CalendarDayShelf/CalendarDayShelf";

jest.mock("@ValenceClient/session/auth", () => ({
  fetchSession: () => new Promise(() => undefined),
}));

const draw = (drawing: ReactElement) => render(drawing, { wrapper: CacheScope });

const ONE = aCalendarEntry({ id: "one", title: "One Show" });

const TWO = aCalendarEntry({ id: "two", title: "Two Show" });

beforeEach(() => {
  jest.spyOn(global, "fetch").mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("CalendarDayShelf", () => {
  it("names the day and lays out what comes out on it in order", async () => {
    const drawn = await draw(
      <CalendarDayShelf
        day={{ date: ONE.date, entries: [ONE, TWO] }}
        name="Tomorrow"
        onFocus={jest.fn()}
        onOpen={jest.fn()}
      />,
    );

    expect(drawn.getByText("Tomorrow")).toBeTruthy();
    const cards = drawn.getAllByRole("button");

    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveAccessibleName("One Show · S2 E5 · Fifth · Not out yet");
    expect(cards[1]).toHaveAccessibleName("Two Show · S2 E5 · Fifth · Not out yet");
  });
});
