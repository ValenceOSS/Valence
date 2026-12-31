import { createElement as mockCreateElement } from "react";
import { Text as mockText } from "react-native";
import { render, userEvent } from "@testing-library/react-native";
import { AShowRow } from "@ValenceMobile/components/TheDownloads/components/AShowRow/AShowRow";

jest.mock("@ValenceMobile/components/ARemotePicture/ARemotePicture", () => ({
  ARemotePicture: ({ uri }: { uri: string }) => mockCreateElement(mockText, null, uri),
}));

describe("AShowRow", () => {
  it("opens the programme’s episodes when pressed", async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <AShowRow show="Severance" artwork={null} facts="3 episodes" onPress={onPress} />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Severance" }));

    expect(onPress).toHaveBeenCalled();
  });
});
