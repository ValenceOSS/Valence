import { fireEvent, render } from "@testing-library/react-native";
import { useVideoPlayer } from "expo-video";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { askWhichPlaylist } from "@ValenceMobile/music/askWhichPlaylist";
import { forgetTheFakePlayer } from "@ValenceMobile/testing/theFakePlayer";
import { TheOnScreen } from "@ValenceMobile/components/Watching/components/TheOnScreen/TheOnScreen";
import type { OnScreen } from "@ValenceContracts/schemas/OnScreen";

jest.mock("@ValenceClient/music/useMyPlaylists", () => ({
  useMyPlaylists: () => ({ mine: [], changed: jest.fn() }),
}));
jest.mock("@ValenceMobile/music/askWhichPlaylist", () => ({ askWhichPlaylist: jest.fn() }));

const ways = { onLookAtPerson: jest.fn(), onAlbum: jest.fn(), onClose: jest.fn() };

const Panel = ({ onScreen, castAt = null }: { onScreen: OnScreen; castAt?: number | null }) => (
  <TheOnScreen
    onScreen={onScreen}
    player={useVideoPlayer("https://valence.test/film")}
    castAt={castAt}
    {...ways}
  />
);

Panel.displayName = "Panel";

const FILM = { people: [aPersonOnScreen(7)], songs: [aSongOnScreen()] };

beforeEach(() => {
  forgetTheFakePlayer();
  jest.clearAllMocks();
});

describe("TheOnScreen", () => {
  it("opens a person and an album, and offers a playlist", async () => {
    const drawn = await render(<Panel onScreen={FILM} />);

    await fireEvent.press(drawn.getByLabelText("Person 7, Part 7"));
    await fireEvent.press(drawn.getByLabelText("First Light, Mara Quill"));
    await fireEvent.press(drawn.getByLabelText("Add to playlist"));

    expect(ways.onLookAtPerson).toHaveBeenCalledWith(7);
    expect(ways.onAlbum).toHaveBeenCalledWith(aSongOnScreen().track?.album.id);
    expect(askWhichPlaylist).toHaveBeenCalled();
  });

  it("follows the Chromecast while it is cast, and says where nobody is recognised", async () => {
    const drawn = await render(<Panel onScreen={FILM} castAt={900} />);

    expect(drawn.getByText("Nobody recognised in this scene")).toBeTruthy();
    expect(drawn.queryByText("Person 7")).toBeNull();
  });

  it("only names a song the library does not have", async () => {
    const drawn = await render(
      <Panel onScreen={{ people: [], songs: [aSongOnScreen({ track: null })] }} />,
    );

    expect(drawn.getByText("First Light")).toBeTruthy();
    expect(drawn.queryByLabelText("Add to playlist")).toBeNull();
  });
});
