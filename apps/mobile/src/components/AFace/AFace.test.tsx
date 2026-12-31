import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { fireEvent, render } from "@testing-library/react-native";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { StyleSheet } from "react-native";
import { z } from "zod";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const GreyedSchema = z.object({ mixBlendMode: z.string() });

const aProfile = (overrides: Partial<ViewerProfile> = {}): ViewerProfile => ({
  id: "176acd29-9b53-4193-831d-291bc7a9d4eb",
  name: "Dan",
  colour: "#e8503a",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

const PLACED = { position: "absolute", left: -255, top: -42.5, width: 340, height: 170 } as const;

const thePicture = () => {
  const [picture] = theDrawnRoot().queryAll((node) => node.type === "Image");

  if (picture === undefined) {
    throw new Error("No picture was drawn.");
  }

  return picture;
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));
});

afterEach(() => {
  forgetPlatform();
});

describe("AFace", () => {
  it("says under a face that it needs a PIN before it can be used", async () => {
    const drawn = await render(<AFace profile={{ ...aProfile(), needsAPin: true }} />);

    expect(drawn.getByText("PIN setup required")).toBeTruthy();
  });

  it("marks a PIN, and a face that needs one, only where a profile is being chosen", async () => {
    const plain = await render(<AFace profile={aProfile({ hasPin: true })} side={100} />);

    expect(plain.queryByLabelText("Has a PIN")).toBeNull();

    const chosen = await render(<AFace profile={aProfile({ hasPin: true })} side={100} showsPin />);

    expect(chosen.getByLabelText("Has a PIN").parent).toHaveStyle({ right: 1 });

    const waiting = await render(
      <AFace profile={{ ...aProfile(), needsAPin: true }} side={100} showsPin />,
    );

    expect(waiting.getByLabelText("PIN setup required")).toBeTruthy();
  });

  it("draws a face that needs a PIN in grey where a profile is being chosen", async () => {
    const drawn = await render(<AFace profile={{ ...aProfile(), needsAPin: true }} showsPin />);
    const greyed = (drawn.root?.queryAll(() => true) ?? []).some(
      (node) =>
        GreyedSchema.safeParse(StyleSheet.flatten(node.props.style)).data?.mixBlendMode ===
        "saturation",
    );

    expect(greyed).toBe(true);
  });

  it("leaves the mark off a child’s face whose holder draws it itself", async () => {
    const drawn = await render(
      <AFace profile={aProfile({ isKids: true })} side={100} isUnmarked />,
    );

    expect(drawn.queryByLabelText("Child profile")).toBeNull();
  });

  it("reads a drawn face clear and paints its colour behind it, so a colour shows at once", async () => {
    const fetched = jest.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => undefined));
    const drawn = await render(
      <AFace
        profile={aProfile({
          avatar: { kind: "drawn", style: "lorelei", seed: "dan", isOnColour: true },
        })}
      />,
    );

    expect(fetched).toHaveBeenCalledWith(expect.stringContaining("/avatars/lorelei?seed=dan"));
    expect(fetched).not.toHaveBeenCalledWith(expect.stringContaining("colour="));
    expect(drawn.getByText("D").parent).toHaveStyle({ backgroundColor: "#e8503a" });

    fetched.mockRestore();
  });

  it("falls back to the initial where there is no picture", async () => {
    const drawn = await render(<AFace profile={aProfile()} />);

    expect(drawn.getByText("D")).toBeTruthy();
  });

  it("keeps the initial until the picture has been read, then draws the picture alone", async () => {
    const drawn = await render(
      <AFace
        profile={aProfile({
          avatar: { kind: "photo", isVideo: false, frame: null, hasFramedPicture: false },
        })}
      />,
    );

    expect(drawn.getByText("D")).toBeTruthy();

    await fireEvent(thePicture(), "load");

    expect(drawn.queryByText("D")).toBeNull();
  });

  it("frames a photograph the way its owner placed it", async () => {
    await render(
      <AFace
        profile={aProfile({
          id: "framed",
          avatar: {
            kind: "photo",
            isVideo: false,
            frame: { zoom: 2, x: 1, y: 0 },
            hasFramedPicture: false,
          },
        })}
      />,
    );

    await fireEvent(thePicture(), "load", {
      nativeEvent: { source: { width: 2000, height: 1000 } },
    });

    expect(thePicture().parent).toHaveStyle(PLACED);
  });

  it("draws a photograph the server framed as it comes, without moving it again", async () => {
    await render(
      <AFace
        profile={aProfile({
          id: "server-framed",
          avatar: {
            kind: "photo",
            isVideo: false,
            frame: { zoom: 2, x: 1, y: 0 },
            hasFramedPicture: true,
          },
        })}
      />,
    );

    await fireEvent(thePicture(), "load", {
      nativeEvent: { source: { width: 2000, height: 1000 } },
    });

    expect(thePicture().parent).not.toHaveStyle(PLACED);
  });

  it("moves a photograph being chosen as its frame is moved, before it is sent", async () => {
    await render(
      <AFace
        profile={aProfile({
          id: "being-chosen",
          avatar: {
            kind: "photo",
            isVideo: false,
            frame: { zoom: 2, x: 1, y: 0 },
            hasFramedPicture: false,
          },
        })}
        picked="file:///chosen.jpg"
      />,
    );

    await fireEvent(thePicture(), "load", {
      nativeEvent: { source: { width: 2000, height: 1000 } },
    });

    expect(thePicture().parent).toHaveStyle(PLACED);
  });
});
