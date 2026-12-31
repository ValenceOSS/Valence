import { render } from "@testing-library/react-native";
import { LyricLine } from "@ValenceTv/screens/NowPlaying/components/LyricLines/components/LyricLine/LyricLine";

const aLine = (
  change: Partial<{
    distance: number;
    canSeek: boolean;
    onPress: () => void;
    onFocus: () => void;
    onLayout: (top: number, height: number) => void;
  }> = {},
) => (
  <LyricLine
    text="Take me back to Eden"
    distance={change.distance ?? 0}
    canSeek={change.canSeek ?? true}
    onPress={change.onPress ?? jest.fn()}
    onFocus={change.onFocus ?? jest.fn()}
    onLayout={change.onLayout ?? jest.fn()}
  />
);

describe("LyricLine", () => {
  it("never fades a far line out altogether", async () => {
    const drawn = await render(aLine({ distance: -10 }));

    expect(drawn.getByText("Take me back to Eden")).toHaveStyle({ opacity: 0.12 });
  });
});
