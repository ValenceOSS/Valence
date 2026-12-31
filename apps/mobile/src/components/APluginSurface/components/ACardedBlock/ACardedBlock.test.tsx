import { render, userEvent, within } from "@testing-library/react-native";
import { Linking } from "react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import type { SurfaceBlock } from "@ValenceSDK/surface/SurfaceBlockSchema";
import { ACardedBlock } from "@ValenceMobile/components/APluginSurface/components/ACardedBlock/ACardedBlock";

const SYNC = { id: "sync" };

const FORGET = { id: "forget" };

const TWO_BUTTONS: SurfaceBlock = {
  type: "section",
  title: "Your account",
  children: [
    { type: "button", label: "Sync now", action: SYNC },
    { type: "button", label: "Forget me", tone: "danger", action: FORGET },
  ],
};

const MAY = {
  pluginId: "anilist",
  fields: {},
  onField: jest.fn(),
  onAct: jest.fn(),
  onFlip: jest.fn(),
  isActing: false,
  pressed: null,
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "https://valence.test" }));
  MAY.onAct.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ACardedBlock", () => {
  it("draws a button as a row, and carries out its action when pressed", async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={{ type: "button", label: "Sync now", action: SYNC }} />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Sync now" }));

    expect(MAY.onAct).toHaveBeenCalledWith(SYNC);
  });

  it("spins only the button pressed, and every button waits for it", async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={TWO_BUTTONS} isActing pressed={SYNC} />,
    );

    const pressed = drawn.getByRole("button", { name: "Sync now" });
    const other = drawn.getByRole("button", { name: "Forget me" });

    expect(within(pressed).getByLabelText("Reading")).toBeTruthy();
    expect(within(other).queryByLabelText("Reading")).toBeNull();
    expect(pressed).toBeDisabled();
    expect(other).toBeDisabled();
  });

  it("spins nothing while nothing is being carried out", async () => {
    const drawn = await render(<ACardedBlock {...MAY} block={TWO_BUTTONS} pressed={SYNC} />);

    expect(drawn.queryByLabelText("Reading")).toBeNull();
    expect(drawn.getByRole("button", { name: "Sync now" })).not.toBeDisabled();
  });

  it("opens a link that is safe to open", async () => {
    const opening = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

    opening.mockClear();

    const drawn = await render(
      <ACardedBlock
        {...MAY}
        block={{ type: "link", label: "Open AniList", url: "https://anilist.co" }}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Open AniList" }));

    expect(opening).toHaveBeenCalledWith("https://anilist.co");
  });

  it("does not open a link that is not over https", async () => {
    const opening = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

    opening.mockClear();

    const drawn = await render(
      <ACardedBlock
        {...MAY}
        block={{ type: "link", label: "Open AniList", url: "http://anilist.co" }}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Open AniList" }));

    expect(opening).not.toHaveBeenCalled();
  });
});
