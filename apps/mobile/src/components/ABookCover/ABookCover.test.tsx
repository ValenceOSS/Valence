import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { z } from "zod";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { ABookCover } from "@ValenceMobile/components/ABookCover/ABookCover";

const COVER = "http://one.local/cover.jpg";

const ShapedSchema = z.object({ width: z.number(), aspectRatio: z.number() });

/**
 * The shape of each part of the cover drawn as wide as it was asked to be.
 *
 * @param wide - How wide it was asked to be.
 * @returns Each one's width over its height.
 */
const shapesDrawn = (wide: number): number[] =>
  theDrawnRoot()
    .queryAll((one) => ShapedSchema.safeParse(StyleSheet.flatten(one.props.style)).success)
    .map((one) => ShapedSchema.parse(StyleSheet.flatten(one.props.style)))
    .filter((shaped) => shaped.width === wide)
    .map((shaped) => shaped.aspectRatio);

describe("ABookCover", () => {
  it("draws the cover where there is one, and none where there is not", async () => {
    await render(<ABookCover title="Book one" cover={COVER} wide={160} isSquare />, {
      wrapper: CacheScope,
    });

    expect(theDrawnRoot().queryAll((one) => one.type === "Image")).toHaveLength(1);

    await render(<ABookCover title="Book one" cover={null} wide={160} isSquare />, {
      wrapper: CacheScope,
    });

    expect(theDrawnRoot().queryAll((one) => one.type === "Image")).toHaveLength(0);
    expect(shapesDrawn(160)).toEqual([1]);
  });
});
