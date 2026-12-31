import { fireEvent, render } from "@testing-library/react-native";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { TheOnScreenStrip } from "@ValenceMobile/components/Watching/components/TheOnScreenStrip/TheOnScreenStrip";

const FILM = { people: [aPersonOnScreen(7)], songs: [aSongOnScreen()] };

describe("TheOnScreenStrip", () => {
  it("opens whoever is in the scene, and the album of the song", async () => {
    const onLookAtPerson = jest.fn();
    const onAlbum = jest.fn();
    const drawn = await render(
      <TheOnScreenStrip
        onScreen={FILM}
        at={30}
        onLookAtPerson={onLookAtPerson}
        onAlbum={onAlbum}
      />,
    );

    await fireEvent.press(drawn.getByLabelText("Person 7, Part 7"));
    await fireEvent.press(drawn.getByLabelText("First Light, Mara Quill"));

    expect(onLookAtPerson).toHaveBeenCalledWith(7);
    expect(onAlbum).toHaveBeenCalledWith(aSongOnScreen().track?.album.id);
  });

  it("draws nothing where nobody is recognised", async () => {
    const drawn = await render(
      <TheOnScreenStrip onScreen={FILM} at={500} onLookAtPerson={jest.fn()} onAlbum={jest.fn()} />,
    );

    expect(drawn.toJSON()).toBeNull();
  });
});
