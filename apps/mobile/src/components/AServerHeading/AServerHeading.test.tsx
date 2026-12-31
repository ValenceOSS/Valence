import { render } from "@testing-library/react-native";
import { AServerHeading } from "@ValenceMobile/components/AServerHeading/AServerHeading";

describe("AServerHeading", () => {
  it("is marked as the start of what follows", async () => {
    const drawn = await render(
      <AServerHeading
        serverId="00000000-0000-4000-8000-00000000c0de"
        name="Marques"
        colour="#e8503a"
        pictureAt={null}
      />,
    );

    expect(drawn.getByText("Marques").parent).toHaveProp("accessibilityRole", "header");
  });
});
