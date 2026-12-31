import { Text } from "react-native";
import { render } from "@testing-library/react-native";
import { pickFromAMenu } from "@ValenceMobile/testing/pickFromAMenu";
import { AMenu } from "@ValenceMobile/components/AMenu/AMenu";

const items = (onHide = jest.fn()) => [
  {
    id: "watched",
    label: "Mark as watched",
    symbol: "checkmark.circle" as const,
    onChoose: jest.fn(),
  },
  {
    id: "hide",
    label: "Hide",
    symbol: "eye.slash" as const,
    startsAGroup: true,
    isDestructive: true,
    onChoose: onHide,
  },
];

describe("AMenu", () => {
  it("does the item picked", async () => {
    const onHide = jest.fn();

    await render(
      <AMenu label="More" items={items(onHide)}>
        <Text>More</Text>
      </AMenu>,
    );

    await pickFromAMenu("Hide");

    expect(onHide).toHaveBeenCalled();
  });
});
