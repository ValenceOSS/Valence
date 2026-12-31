import { fireEvent, render } from "@testing-library/react-native";
import { AVideoRemoteBar } from "@ValenceMobile/components/AVideoRemoteBar/AVideoRemoteBar";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { TheVideoRemoteBeside } from "@ValenceMobile/components/SignedIn/components/TheVideoRemoteBeside/TheVideoRemoteBeside";

jest.mock("@ValenceMobile/components/AVideoRemoteBar/AVideoRemoteBar", () => ({
  AVideoRemoteBar: jest.fn(() => null),
}));

const BESIDE = { playerFrom: 40, playerWide: 320, middle: 50 };

beforeEach(() => {
  jest.mocked(AVideoRemoteBar).mockClear();
  holdAWindowOf(1194, 834);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("TheVideoRemoteBeside", () => {
  it("sits level with the tabs once it knows how tall it is", async () => {
    await render(<TheVideoRemoteBeside beside={BESIDE} onOpen={jest.fn()} />);

    expect(theDrawnRoot()).toHaveStyle({ bottom: 50 });

    await fireEvent(theDrawnRoot(), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 60 } },
    });

    expect(theDrawnRoot()).toHaveStyle({ bottom: 20 });
  });
});
