import { fireEvent, render } from "@testing-library/react-native";
import { Text } from "react-native";
import { TypedSearch } from "@ValenceTv/components/SystemSearch/components/TypedSearch/TypedSearch";

describe("TypedSearch", () => {
  it("says how much room the results have", async () => {
    const onResultsLayout = jest.fn();
    const drawn = await render(
      <TypedSearch placeholder="Search" onChangeText={jest.fn()} onResultsLayout={onResultsLayout}>
        <Text>A result</Text>
      </TypedSearch>,
    );

    await fireEvent(drawn.getByTestId("search-results"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 1740, height: 700 } },
    });

    expect(onResultsLayout).toHaveBeenCalledWith({ width: 1740, height: 700 });
  });
});
