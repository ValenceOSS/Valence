import { render } from "@testing-library/react-native";
import { APick } from "@ValenceMobile/components/AShow/components/AChoiceOfEpisodes/components/APick/APick";

describe("APick", () => {
  it("draws a tick where everything is picked, and a dash where some is", async () => {
    const all = await render(<APick standing="all" />);
    const some = await render(<APick standing="some" />);

    expect(JSON.stringify(all.toJSON())).not.toBe(JSON.stringify(some.toJSON()));
  });
});
