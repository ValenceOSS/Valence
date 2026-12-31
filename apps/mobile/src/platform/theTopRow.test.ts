import { requireOptionalNativeModule } from "expo";
import { theTopRow } from "@ValenceMobile/platform/theTopRow";

jest.mock("expo", () => ({
  ...jest.requireActual<object>("expo"),
  requireOptionalNativeModule: jest.fn(),
}));

const CAMERA = { x: 170, y: 11, width: 53, height: 53 };

beforeEach(() => {
  jest.mocked(requireOptionalNativeModule).mockReset();
});

describe("theTopRow", () => {
  it("says the phone neither folds nor has cameras in a build without the Swift that knows", async () => {
    jest.mocked(requireOptionalNativeModule).mockReturnValue(null);

    expect(await theTopRow()).toEqual({ hasAHinge: false, cameras: [] });
  });

  it("says the same where the module cannot read the top row", async () => {
    jest.mocked(requireOptionalNativeModule).mockReturnValue({});

    expect(await theTopRow()).toEqual({ hasAHinge: false, cameras: [] });
  });

  it("answers with whether the phone folds and where its cameras sit", async () => {
    jest.mocked(requireOptionalNativeModule).mockReturnValue({
      theTopRow: () => Promise.resolve({ hasAHinge: true, cameras: [CAMERA] }),
    });

    expect(await theTopRow()).toEqual({ hasAHinge: true, cameras: [CAMERA] });
    expect(requireOptionalNativeModule).toHaveBeenCalledWith("ValenceSideStrip");
  });
});
