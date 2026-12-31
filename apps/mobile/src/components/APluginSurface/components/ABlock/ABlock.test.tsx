import { fireEvent, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { ABlock } from "@ValenceMobile/components/APluginSurface/components/ABlock/ABlock";

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "https://valence.test" }));
});

describe("ABlock", () => {
  it("draws a danger button and presses it", async () => {
    const onAct = jest.fn();
    const drawn = await render(
      <ABlock
        block={{
          type: "button",
          label: "Forget",
          tone: "danger",
          icon: "trash",
          action: { id: "forget" },
        }}
        pluginId="anilist"
        fields={{}}
        onField={jest.fn()}
        onAct={onAct}
        onFlip={jest.fn()}
        isActing={false}
      />,
    );

    await userEvent.press(drawn.getByText("Forget"));

    expect(onAct).toHaveBeenCalledWith({ id: "forget" });
  });

  it("draws a plugin picture from this server, described for somebody who cannot see it", async () => {
    const drawn = await render(
      <ABlock
        block={{
          type: "image",
          image: { kind: "asset", name: "banner.png" },
          alt: "The AniList banner",
        }}
        pluginId="anilist"
        fields={{}}
        onField={jest.fn()}
        onAct={jest.fn()}
        onFlip={jest.fn()}
        isActing={false}
      />,
    );

    expect(drawn.getByLabelText("The AniList banner")).toBeTruthy();
    expect(JSON.stringify(drawn.toJSON())).toContain(
      "https://valence.test/api/plugins/anilist/assets/banner.png",
    );
  });

  it("passes a toggle’s change up", async () => {
    const onField = jest.fn();
    const drawn = await render(
      <ABlock
        block={{ type: "toggle", field: "sync", label: "Sync", value: false, help: "Every hour" }}
        pluginId="anilist"
        fields={{ sync: false }}
        onField={onField}
        onAct={jest.fn()}
        onFlip={jest.fn()}
        isActing={false}
      />,
    );

    expect(drawn.getByText("Every hour")).toBeTruthy();

    await fireEvent(drawn.getByLabelText("Sync"), "valueChange", true);

    expect(onField).toHaveBeenCalledWith("sync", true);
  });

  it("flips a toggle that acts as it flips through the plugin, not as a field", async () => {
    const onField = jest.fn();
    const onFlip = jest.fn();
    const drawn = await render(
      <ABlock
        block={{
          type: "toggle",
          field: "scrobble",
          label: "Scrobble",
          value: false,
          action: { id: "save" },
        }}
        pluginId="listenbrainz"
        fields={{ scrobble: false }}
        onField={onField}
        onAct={jest.fn()}
        onFlip={onFlip}
        isActing={false}
      />,
    );

    await fireEvent(drawn.getByLabelText("Scrobble"), "valueChange", true);

    expect(onFlip).toHaveBeenCalledWith("scrobble", true, { id: "save" });
    expect(onField).not.toHaveBeenCalled();
  });

  it("holds off a toggle that acts as it flips while the plugin answers a press", async () => {
    const drawn = await render(
      <ABlock
        block={{
          type: "toggle",
          field: "scrobble",
          label: "Scrobble",
          value: false,
          action: { id: "save" },
        }}
        pluginId="listenbrainz"
        fields={{ scrobble: false }}
        onField={jest.fn()}
        onAct={jest.fn()}
        onFlip={jest.fn()}
        isActing
      />,
    );

    expect(drawn.getByLabelText("Scrobble")).toBeDisabled();
  });
});
