import { render } from "@testing-library/react-native";
import { useFollowTheTelevision } from "@ValenceClient/video/useFollowTheTelevision";
import { TheVideoFollower } from "@ValenceMobile/components/TheVideoFollower/TheVideoFollower";

jest.mock("@ValenceClient/video/useFollowTheTelevision", () => ({
  useFollowTheTelevision: jest.fn(),
}));

describe("TheVideoFollower", () => {
  it("says so while the phone is showing a film of its own", async () => {
    await render(<TheVideoFollower isBusy />);

    expect(useFollowTheTelevision).toHaveBeenLastCalledWith(true);
  });
});
