import { describe, expect, it } from "vitest";
import { withSource } from "@ValenceLabsScripts/withSource";

describe("withSource", () => {
  it("hands a Demo the source it holds", () => {
    const page = '<Demo title="Primary">\n  <Button>Save</Button>\n</Demo>';
    expect(withSource(page)).toBe(
      '<Demo title="Primary" code={"<Button>Save</Button>"}>\n  <Button>Save</Button>\n</Demo>',
    );
  });

  it("leaves a Demo that holds nothing alone", () => {
    expect(withSource('<Demo title="Empty" />')).toBe('<Demo title="Empty" />');
  });
});
