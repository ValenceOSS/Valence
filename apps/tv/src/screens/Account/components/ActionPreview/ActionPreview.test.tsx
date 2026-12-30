import { Server } from "@keyline-icons/react-native";
import { render } from "@testing-library/react-native";
import { ActionPreview } from "@ValenceTv/screens/Account/components/ActionPreview/ActionPreview";

describe("ActionPreview", () => {
  it("takes no presses, since the remote stays on the row", async () => {
    const drawn = await render(<ActionPreview icon={Server} label="Change server" />);

    expect(drawn.getByText("Change server").parent).toHaveProp("pointerEvents", "none");
  });
});
