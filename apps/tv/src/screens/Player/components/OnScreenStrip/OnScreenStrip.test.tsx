import { render } from "@testing-library/react-native";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { OnScreenStrip } from "@ValenceTv/screens/Player/components/OnScreenStrip/OnScreenStrip";

describe("OnScreenStrip", () => {
  it("shows the song and as many people as fit", async () => {
    const people = Array.from({ length: 8 }, (_, at) => aPersonOnScreen(at + 1));
    const drawn = await render(<OnScreenStrip now={{ people, song: aSongOnScreen() }} />);

    expect(drawn.getByText("First Light")).toBeTruthy();
    expect(drawn.getByText("Person 4")).toBeTruthy();
    expect(drawn.queryByText("Person 5")).toBeNull();
  });
});
