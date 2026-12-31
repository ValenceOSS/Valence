import { render } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { makeMutable } from "react-native-reanimated";
import { ARowSlot } from "@ValenceMobile/components/AWhoIsWatching/components/AFaceRow/components/ARowSlot/ARowSlot";

const PlacedSchema = z.object({
  opacity: z.number(),
  transform: z.array(z.object({ scale: z.number() })),
});

describe("ARowSlot", () => {
  it("draws its face smaller and fainter beside the middle", async () => {
    const drawn = await render(
      <ARowSlot at={1} scrolled={makeMutable(0)} wide={150} side={168}>
        <Text>Dan</Text>
      </ARowSlot>,
    );

    const placed = PlacedSchema.parse(
      StyleSheet.flatten(drawn.getByText("Dan").parent?.props.style),
    );

    expect(placed.opacity).toBeCloseTo(0.55);
    expect(placed.transform[0]?.scale).toBeCloseTo(0.62);
  });
});
