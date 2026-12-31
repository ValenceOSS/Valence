import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { theSheetsAsked } from "@ValenceMobile/platform/theSheetsAsked";
import { fireEvent, render } from "@testing-library/react-native";
import { AMissingSong } from "@ValenceMobile/components/ATrackList/components/AMissingSong/AMissingSong";

const mockPicture = jest.fn<null, [string]>(() => null);

jest.mock("@ValenceMobile/components/ARemotePicture/ARemotePicture", () => ({
  ARemotePicture: ({ uri }: { uri: string }) => mockPicture(uri),
}));

describe("AMissingSong", () => {
  it("names the song, who it is by and that the library does not have it", async () => {
    const drawn = await render(
      <AMissingSong title="Low Tide" artist="Mara Quill" hasCover coverUrl={null} />,
    );

    expect(drawn.getByText("Low Tide")).toBeTruthy();
    expect(drawn.getByText("Mara Quill · Not in your library")).toBeTruthy();
    expect(drawn.queryByLabelText("More for Low Tide")).toBeNull();
  });

  it("draws a cover kept on this server from the server’s own address", async () => {
    installPlatform(aFakePlatform({ serverAddress: () => "https://valence.test" }));

    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover
        coverUrl="/api/music/catalogue/named-covers?title=Low+Tide&artist=Mara+Quill"
      />,
    );

    expect(drawn.getByText("Low Tide")).toBeTruthy();
    expect(mockPicture).toHaveBeenCalledWith(
      "https://valence.test/api/music/catalogue/named-covers?title=Low+Tide&artist=Mara+Quill",
    );
  });

  it("finds its album to request when pressed, where somebody may", async () => {
    const onChoose = jest.fn();
    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover
        coverUrl={null}
        onChoose={onChoose}
      />,
    );

    await fireEvent.press(drawn.getByLabelText("Request the album Low Tide is on"));

    expect(onChoose).toHaveBeenCalledTimes(1);
  });

  it("names the song itself on its request where that offers the song alone", async () => {
    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover
        coverUrl={null}
        asksForTheSong
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByLabelText("Request Low Tide")).toBeTruthy();
  });

  it("says a song asked for already is requested, offering no request", async () => {
    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover
        coverUrl={null}
        asksForTheSong
        isRequested
        onChoose={jest.fn()}
      />,
    );

    expect(drawn.getByText("Requested")).toBeTruthy();
    expect(drawn.queryByLabelText("Request Low Tide")).toBeNull();
  });

  it("takes it out of a playlist of yours from its menu", async () => {
    const onRemove = jest.fn();

    jest.spyOn(theSheetsAsked(), "ask").mockImplementation((asked, told) => {
      told(asked.options.indexOf("Remove from this playlist"));
    });

    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover={false}
        coverUrl={null}
        onRemove={onRemove}
      />,
    );

    await fireEvent.press(drawn.getByLabelText("More for Low Tide"));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("opens its artist or its album from its menu, where it may", async () => {
    const onArtist = jest.fn();
    const onAlbum = jest.fn();
    let offered: readonly string[] = [];

    jest.spyOn(theSheetsAsked(), "ask").mockImplementation((asked, told) => {
      offered = asked.options;
      told(asked.options.indexOf("Go to artist"));
    });

    const drawn = await render(
      <AMissingSong
        title="Low Tide"
        artist="Mara Quill"
        hasCover={false}
        coverUrl={null}
        onArtist={onArtist}
        onAlbum={onAlbum}
      />,
    );

    await fireEvent.press(drawn.getByLabelText("More for Low Tide"));

    expect(offered).toEqual(["Go to artist", "Go to album", "Cancel"]);
    expect(onArtist).toHaveBeenCalledTimes(1);
    expect(onAlbum).not.toHaveBeenCalled();
  });
});
