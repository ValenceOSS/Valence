import { describe, expect, it } from "vitest";
import { messageFrom } from "@ValenceI18n/messageFrom";

describe("messageFrom", () => {
  it("reads a refusal as the message it gave", () => {
    expect(messageFrom({ error: "Gone", code: "common.notFound", values: {} })).toEqual({
      code: "common.notFound",
      message: "Gone",
      values: {},
    });
  });
});
