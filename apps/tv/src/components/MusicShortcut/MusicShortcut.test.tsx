import { createRef } from "react";
import { render } from "@testing-library/react-native";
import { MusicShortcut } from "@ValenceTv/components/MusicShortcut/MusicShortcut";
import type { View } from "react-native";
import type { MusicItem } from "@ValenceTv/music/MusicItem";

const PLAYLIST: MusicItem = {
  kind: "playlist",
  id: "00000000-0000-4000-8000-000000000001",
  title: "Late Night",
  detail: "Playlist",
  art: null,
  view: { kind: "playlist", id: "00000000-0000-4000-8000-000000000001" },
};

describe("MusicShortcut", () => {
  it("hands itself over for the remote to be sent to it", async () => {
    const ref = createRef<View>();

    await render(<MusicShortcut item={PLAYLIST} width={400} onPress={jest.fn()} ref={ref} />);

    expect(ref.current).not.toBeNull();
  });
});
