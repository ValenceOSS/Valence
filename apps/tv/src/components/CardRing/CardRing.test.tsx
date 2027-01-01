import { Platform } from "react-native";
import { render } from "@testing-library/react-native";
import { CardRing } from "@ValenceTv/components/CardRing/CardRing";

const was = Platform.OS;

afterEach(() => {
  Platform.OS = was;
});

describe("CardRing", () => {
  it("rings the picture a little way outside it on Android TV", async () => {
    Platform.OS = "android";

    const drawn = await render(<CardRing isShown height={200} cornerRadius={20} />);

    expect(drawn.root).toHaveStyle({ height: 220, borderRadius: 30 });
  });

  it("draws nothing on an Apple TV", async () => {
    Platform.OS = "ios";

    const drawn = await render(<CardRing isShown height={200} cornerRadius={20} />);

    expect(drawn.toJSON()).toBeNull();
  });
});
