import { describe, expect, it } from "vitest";
import { SurfaceSchema } from "@ValenceSDK/surface/SurfaceSchema";
import { withSaveButtons } from "@ValenceServer/plugins/surfaces/withSaveButtons";

describe("withSaveButtons", () => {
  it("moves a switch’s action onto a Save button after the blocks it sits among", () => {
    expect(
      withSaveButtons({
        blocks: [
          {
            type: "section",
            title: "Keeping up to date",
            children: [
              {
                type: "toggle",
                field: "twoWay",
                label: "Update my lists",
                value: true,
                action: { id: "save" },
              },
              { type: "text", text: "Only what you finish here." },
            ],
          },
        ],
      }),
    ).toEqual({
      blocks: [
        {
          type: "section",
          title: "Keeping up to date",
          children: [
            { type: "toggle", field: "twoWay", label: "Update my lists", value: true },
            { type: "text", text: "Only what you finish here." },
            { type: "button", label: "Save", action: { id: "save" }, tone: "secondary" },
          ],
        },
      ],
    });
  });

  it("gives switches sharing an action one Save button, and each different action its own", () => {
    const settled = withSaveButtons({
      redrawAfterSeconds: 10,
      blocks: [
        { type: "toggle", field: "a", label: "A", value: true, action: { id: "save" } },
        { type: "toggle", field: "b", label: "B", value: false, action: { id: "save" } },
        {
          type: "toggle",
          field: "c",
          label: "C",
          value: false,
          action: { id: "keep", payload: { list: "c" }, confirm: "Keep it?" },
        },
        { type: "toggle", field: "d", label: "D", value: false },
      ],
    });

    expect(SurfaceSchema.parse(settled)).toEqual(settled);
    expect(settled.redrawAfterSeconds).toBe(10);
    expect(settled.blocks.filter((block) => block.type === "button")).toEqual([
      { type: "button", label: "Save", action: { id: "save" }, tone: "secondary" },
      {
        type: "button",
        label: "Save",
        action: { id: "keep", payload: { list: "c" }, confirm: "Keep it?" },
        tone: "secondary",
      },
    ]);
  });

  it("counts actions as one whatever their payload’s order, keeps a confirmation apart, and adds none a button already sends", () => {
    const settled = withSaveButtons({
      blocks: [
        {
          type: "toggle",
          field: "a",
          label: "A",
          value: true,
          action: { id: "keep", payload: { list: "a", week: 1 } },
        },
        {
          type: "toggle",
          field: "b",
          label: "B",
          value: true,
          action: { id: "keep", payload: { week: 1, list: "a" } },
        },
        {
          type: "toggle",
          field: "c",
          label: "C",
          value: true,
          action: { id: "keep", payload: { list: "a", week: 1 }, confirm: "Keep it?" },
        },
        { type: "toggle", field: "d", label: "D", value: true, action: { id: "save" } },
        { type: "button", label: "Save everything", action: { id: "save" } },
      ],
    });

    expect(settled.blocks.filter((block) => block.type === "button")).toEqual([
      { type: "button", label: "Save everything", action: { id: "save" } },
      {
        type: "button",
        label: "Save",
        action: { id: "keep", payload: { list: "a", week: 1 } },
        tone: "secondary",
      },
      {
        type: "button",
        label: "Save",
        action: { id: "keep", payload: { list: "a", week: 1 }, confirm: "Keep it?" },
        tone: "secondary",
      },
    ]);
  });

  it("adds no Save to a section where a button elsewhere on the surface already sends its action", () => {
    const settled = withSaveButtons({
      blocks: [
        {
          type: "section",
          title: "Scrobbling",
          children: [
            { type: "toggle", field: "a", label: "A", value: true, action: { id: "save" } },
          ],
        },
        { type: "button", label: "Save everything", action: { id: "save" } },
      ],
    });

    expect(settled.blocks[0]).toEqual({
      type: "section",
      title: "Scrobbling",
      children: [{ type: "toggle", field: "a", label: "A", value: true }],
    });
  });

  it("only takes the actions off where Save buttons would take the surface past its limits", () => {
    const settled = withSaveButtons({
      blocks: [
        { type: "toggle", field: "a", label: "A", value: true, action: { id: "save" } },
        ...Array.from({ length: 199 }, (_, at) => ({
          type: "text" as const,
          text: `Line ${at.toString()}`,
        })),
      ],
    });

    expect(SurfaceSchema.safeParse(settled).success).toBe(true);
    expect(settled.blocks).toHaveLength(200);
    expect(settled.blocks[0]).toEqual({ type: "toggle", field: "a", label: "A", value: true });
  });

  it("leaves a surface with no switch actions as it was", () => {
    const surface = {
      blocks: [
        { type: "toggle" as const, field: "a", label: "A", value: true },
        { type: "button" as const, label: "Import", action: { id: "import" } },
      ],
    };

    expect(withSaveButtons(surface)).toEqual(surface);
  });
});
