import { fireEvent, render } from "@testing-library/react-native";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { APicture } from "@ValenceMobile/components/APicture/APicture";

describe("APicture", () => {
  it("says so where the picture cannot be had", async () => {
    const onMissing = jest.fn();
    await render(
      <APicture
        picture={{ uri: "http://one.local/gone.jpg", isDrawn: false }}
        onMissing={onMissing}
      />,
    );

    await fireEvent(theDrawnRoot(), "error");

    expect(onMissing).toHaveBeenCalled();
  });
});
