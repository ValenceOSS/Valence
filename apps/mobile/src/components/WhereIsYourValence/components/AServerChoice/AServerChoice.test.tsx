import { render } from "@testing-library/react-native";
import { AServerChoice } from "@ValenceMobile/components/WhereIsYourValence/components/AServerChoice/AServerChoice";

describe("AServerChoice", () => {
  it("shows Valence’s layers for a server with no logo", async () => {
    const drawn = await render(
      <AServerChoice
        name="Valence"
        address="http://localhost:8431"
        logo={null}
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText("Valence")).toBeTruthy();
  });

  it("shows the logo a server was given in place of Valence’s", async () => {
    const drawn = await render(
      <AServerChoice
        name="Home Cinema"
        address="http://localhost:8433"
        logo="http://localhost:8433/api/brand/logo?v=a.png"
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText("Home Cinema’s logo")).toBeTruthy();
    expect(drawn.queryByLabelText("Valence")).toBeNull();
  });
});
