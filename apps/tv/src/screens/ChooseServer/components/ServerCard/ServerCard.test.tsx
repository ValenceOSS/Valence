import { render } from "@testing-library/react-native";
import { Server } from "@keyline-icons/react-native";
import { ServerCard } from "@ValenceTv/screens/ChooseServer/components/ServerCard/ServerCard";

describe("ServerCard", () => {
  it("says a server that answered just now is available where it has no address to show", async () => {
    const drawn = await render(
      <ServerCard
        name="Living room"
        address={null}
        icon={Server}
        isAvailable
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByText("Available")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Living room" })).toBeTruthy();
  });

  it("shows only the name where there is nothing else to say", async () => {
    const drawn = await render(
      <ServerCard name="Living room" address={null} icon={Server} onPress={jest.fn()} />,
    );

    expect(drawn.queryByText("Available")).toBeNull();
  });

  it("shows Valence’s layers for a server with no logo", async () => {
    const drawn = await render(
      <ServerCard name="Valence" address="localhost:8431" logo={null} onPress={jest.fn()} />,
    );

    expect(drawn.getByLabelText("Valence")).toBeTruthy();
  });

  it("shows the logo a server was given in place of Valence’s", async () => {
    const drawn = await render(
      <ServerCard
        name="Home Cinema"
        address="localhost:8433"
        logo="http://localhost:8433/api/brand/logo?v=a.png"
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText("Home Cinema’s logo")).toBeTruthy();
    expect(drawn.queryByLabelText("Valence")).toBeNull();
  });

  it("draws the picture behind the server’s sign-in screen, hidden from anybody reading the screen", async () => {
    const drawn = await render(
      <ServerCard
        name="Xtream Test"
        address="localhost:8431"
        logo={null}
        backdrop="http://localhost:8431/api/splashscreen"
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByRole("button", { name: "Xtream Test, localhost:8431" })).toBeTruthy();
    expect(drawn.getByTestId("backdrop", { includeHiddenElements: true })).toBeTruthy();
  });
});
