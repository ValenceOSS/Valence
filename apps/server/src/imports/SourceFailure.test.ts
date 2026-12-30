import { describe, expect, it } from "vitest";
import { MessageError } from "@ValenceI18n/MessageError";
import { toMessage } from "@ValenceI18n/toMessage";
import { SourceFailure } from "./SourceFailure";

const SAID = toMessage("error.imports.noSuchSource");

describe("SourceFailure", () => {
  it("carries what went wrong and the status the source answered with", () => {
    const failure = new SourceFailure(SAID, 401);

    expect(failure).toBeInstanceOf(MessageError);
    expect(failure.name).toBe("SourceFailure");
    expect(failure.status).toBe(401);
  });

  it("has no status when the source never answered", () => {
    expect(new SourceFailure(SAID).status).toBeNull();
  });
});
