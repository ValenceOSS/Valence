import { Play } from "@keyline-icons/react-native";
import { render } from "@testing-library/react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";

describe("Icon", () => {
  it("is passed over by anybody who cannot see it, where the words beside it already said it", async () => {
    const drawn = await render(<Icon of={Play} colour="#ffffff" />);

    expect(drawn.queryByLabelText("Play")).toBeNull();
  });
});
