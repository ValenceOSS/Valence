import { render, userEvent, waitFor } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { saveProfile } from "@ValenceClient/profiles/fetchProfiles";
import { aProfile } from "@ValenceMobile/testing/aProfile";
import { AFaceChooser } from "@ValenceMobile/components/TheAccount/components/AFaceChooser/AFaceChooser";

jest.mock("@ValenceClient/profiles/fetchProfiles", () => ({
  ...jest.requireActual<object>("@ValenceClient/profiles/fetchProfiles"),
  saveProfile: jest.fn(() => Promise.resolve(true)),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(saveProfile).mockClear();
});

const chooser = () =>
  render(
    <AFaceChooser
      profile={aProfile()}
      from={null}
      onLand={jest.fn()}
      onClose={jest.fn()}
      onMore={jest.fn()}
    />,
    { wrapper: CacheScope },
  );

describe("AFaceChooser", () => {
  it("saves the face in the middle as the profile picture", async () => {
    const drawn = await chooser();

    await userEvent.press(drawn.getByText("Save"));

    await waitFor(() => {
      expect(saveProfile).toHaveBeenCalledWith(aProfile().id, aProfile().name, aProfile().colour, {
        kind: "drawn",
        style: "adventurer",
        seed: aProfile().id,
      });
    });
  });

  it("draws new faces from shuffle, and saves those", async () => {
    const drawn = await chooser();

    await userEvent.press(drawn.getByText("Shuffle"));
    await userEvent.press(drawn.getByText("Save"));

    await waitFor(() => {
      expect(saveProfile).toHaveBeenCalled();
    });
    expect(jest.mocked(saveProfile).mock.calls[0]?.[3]).not.toEqual({
      kind: "drawn",
      style: "adventurer",
      seed: aProfile().id,
    });
  });
});
