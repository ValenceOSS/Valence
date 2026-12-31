import { render } from "@testing-library/react-native";
import { TheBadges } from "@ValenceMobile/components/TheBadges/TheBadges";

describe("TheBadges", () => {
  it("shortens the long names where it is asked to be short", async () => {
    const drawn = await render(<TheBadges badges={["Dolby Vision"]} isShort />);

    expect(drawn.getByText("DV")).toBeTruthy();
  });

  it("draws the certificate even where there is nothing else to say", async () => {
    const drawn = await render(
      <TheBadges badges={[]} rating={{ certification: "PG-13", region: "US" }} />,
    );

    expect(drawn.getByLabelText("Rated PG-13 by the MPA")).toBeTruthy();
  });
});
