import { StyleSheet } from "react-native";
import { render } from "@testing-library/react-native";
import type { RenderResult } from "@testing-library/react-native";
import { z } from "zod";
import { DotField } from "@ValenceTv/components/DotField/DotField";

const RowSchema = z.object({
  height: z.number(),
  opacity: z.number().optional(),
  experimental_backgroundImage: z.string(),
});

const rows = (drawn: RenderResult) =>
  drawn.container
    .queryAll((node) => node.type === "View")
    .flatMap((node) => {
      const row = RowSchema.safeParse(StyleSheet.flatten(node.props.style));

      return row.success
        ? [
            {
              height: row.data.height,
              ...(row.data.opacity === undefined ? {} : { opacity: row.data.opacity }),
            },
          ]
        : [];
    });

describe("DotField", () => {
  it("fades over one row at least, however short the fade", async () => {
    const drawn = await render(<DotField high={10} fadesOver={0} />);

    expect(rows(drawn).slice(1)).toHaveLength(1);
  });
});
