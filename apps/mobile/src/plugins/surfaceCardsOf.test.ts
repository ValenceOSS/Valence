import { surfaceCardsOf } from "@ValenceMobile/plugins/surfaceCardsOf";

describe("surfaceCardsOf", () => {
  it("leaves words and notices with no card open above the cards", () => {
    expect(
      surfaceCardsOf([
        { type: "text", text: "Connects your account." },
        { type: "notice", tone: "info", text: "Signed in." },
      ]),
    ).toEqual([
      { kind: "loose", block: { type: "text", text: "Connects your account." } },
      { kind: "loose", block: { type: "notice", tone: "info", text: "Signed in." } },
    ]);
  });

  it("starts a card under a heading and gathers what follows into it", () => {
    expect(
      surfaceCardsOf([
        { type: "heading", text: "Account" },
        { type: "text", text: "Signed in as Dan." },
        { type: "link", label: "Open", url: "https://example.com" },
      ]),
    ).toEqual([
      {
        kind: "card",
        title: "Account",
        blocks: [
          { type: "text", text: "Signed in as Dan." },
          { type: "link", label: "Open", url: "https://example.com" },
        ],
      },
    ]);
  });

  it("gathers a control with no card open into an untitled card of its own", () => {
    expect(surfaceCardsOf([{ type: "progress", value: 0.5 }])).toEqual([
      { kind: "card", title: undefined, blocks: [{ type: "progress", value: 0.5 }] },
    ]);
  });

  it("ends a card at a divider", () => {
    expect(
      surfaceCardsOf([
        { type: "heading", text: "Account" },
        { type: "progress", value: 0.5 },
        { type: "divider" },
        { type: "text", text: "Below the line." },
      ]),
    ).toEqual([
      { kind: "card", title: "Account", blocks: [{ type: "progress", value: 0.5 }] },
      { kind: "loose", block: { type: "text", text: "Below the line." } },
    ]);
  });

  it("makes each section and list a card under its own title", () => {
    expect(
      surfaceCardsOf([
        { type: "section", title: "Sync", children: [{ type: "text", text: "Every hour." }] },
        { type: "list", title: "Devices", rows: [{ type: "row", label: "Phone" }] },
      ]),
    ).toEqual([
      { kind: "card", title: "Sync", blocks: [{ type: "text", text: "Every hour." }] },
      { kind: "card", title: "Devices", blocks: [{ type: "row", label: "Phone" }] },
    ]);
  });

  it("names an untitled section with the heading straight over it", () => {
    expect(
      surfaceCardsOf([
        { type: "heading", text: "Sync" },
        { type: "section", children: [{ type: "text", text: "Every hour." }] },
      ]),
    ).toEqual([{ kind: "card", title: "Sync", blocks: [{ type: "text", text: "Every hour." }] }]);
  });

  it("keeps a heading over a titled section apart from it", () => {
    expect(
      surfaceCardsOf([
        { type: "heading", text: "Settings" },
        { type: "section", title: "Sync", children: [{ type: "text", text: "Every hour." }] },
      ]),
    ).toEqual([
      { kind: "loose", block: { type: "heading", text: "Settings" } },
      { kind: "card", title: "Sync", blocks: [{ type: "text", text: "Every hour." }] },
    ]);
  });

  it("leaves a heading with nothing under it a heading", () => {
    expect(surfaceCardsOf([{ type: "heading", text: "Nothing yet" }])).toEqual([
      { kind: "loose", block: { type: "heading", text: "Nothing yet" } },
    ]);
  });

  it("drops a section with nothing in it and no title", () => {
    expect(surfaceCardsOf([{ type: "section", children: [] }])).toEqual([]);
  });
});
