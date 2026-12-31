import { render } from "@testing-library/react-native";
import { AnOpenedHeadline } from "@ValenceMobile/components/AnOpenedHeadline/AnOpenedHeadline";

describe("AnOpenedHeadline", () => {
  it("leaves out what it was not given", async () => {
    const drawn = await render(
      <AnOpenedHeadline facts="" rating={null} quality={["4K"]} statuses={[]} />,
    );

    expect(drawn.getByText("4K")).toBeTruthy();
    expect(drawn.queryByLabelText(/Rated /)).toBeNull();
    expect(drawn.getAllByText(/./)).toHaveLength(1);
  });
});
