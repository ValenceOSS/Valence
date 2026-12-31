import { render, userEvent, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchSession } from "@ValenceClient/session/auth";
import { Phone } from "@ValenceMobile/Phone";

jest.mock("@ValenceClient/session/auth");

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(fetchSession).mockResolvedValue(null);
  globalThis.fetch = jest
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ profiles: [], splashscreen: null })));
});

describe("Phone", () => {
  it("asks where the server is, where this phone has not been told", async () => {
    const drawn = await render(<Phone />);

    await waitFor(() => {
      expect(drawn.getByText("Connect to your server")).toBeTruthy();
    });
  });

  it("goes straight to the faces where it has been told", async () => {
    await AsyncStorage.setItem("valence.server.address", "http://192.168.1.36:8420");

    const drawn = await render(<Phone />);

    await waitFor(() => {
      expect(drawn.getByText("Who’s watching?")).toBeTruthy();
    });
  });

  it("forgets the server it was on once a different one is asked for, so it asks again next time", async () => {
    await AsyncStorage.setItem("valence.server.address", "http://192.168.1.36:8420");

    const drawn = await render(<Phone />);

    await userEvent.press(await drawn.findByText("Change server"));

    await waitFor(() => {
      expect(drawn.getByText("Connect to your server")).toBeTruthy();
    });
    await expect(AsyncStorage.getItem("valence.server.address")).resolves.toBeNull();
  });
});
