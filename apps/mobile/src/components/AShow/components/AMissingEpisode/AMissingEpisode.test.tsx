import { render } from "@testing-library/react-native";
import { AMissingEpisode } from "@ValenceMobile/components/AShow/components/AMissingEpisode/AMissingEpisode";

describe("AMissingEpisode", () => {
  it("says which episode the library is missing, and when it aired", async () => {
    const drawn = await render(
      <AMissingEpisode at={4} title="The You You Are" stillUrl={null} airs="Airs Friday" />,
    );

    expect(drawn.getByText(/The You You Are/u)).toBeTruthy();
    expect(drawn.getByText("Not in any library · Airs Friday")).toBeTruthy();
  });

  it("says how far it has got where somebody asked for it, beneath its line", async () => {
    const drawn = await render(
      <AMissingEpisode
        at={4}
        title="The You You Are"
        stillUrl={null}
        airs="Airs Friday"
        onTheWay="awaitingApproval"
      />,
    );

    expect(drawn.getByText("Not in any library · Airs Friday")).toBeTruthy();
    expect(drawn.getByText("Waiting for approval")).toBeTruthy();
  });
});
