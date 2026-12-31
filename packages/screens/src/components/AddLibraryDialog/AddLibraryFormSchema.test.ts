import { describe, expect, it } from "vitest";
import { AddLibraryFormSchema } from "@ValenceScreens/components/AddLibraryDialog/AddLibraryFormSchema";

const FILLED = {
  name: "Films",
  preset: "movies",
  customKind: "movies" as const,
  flavour: "",
  path: "/media/films",
};

const problemsOf = (form: typeof FILLED): Record<string, string> => {
  const parsed = AddLibraryFormSchema.safeParse(form);

  return parsed.success
    ? {}
    : Object.fromEntries(
        parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
      );
};

describe("AddLibraryFormSchema", () => {
  it("requires a name, and not one of only spaces", () => {
    expect(problemsOf({ ...FILLED, name: "   " }).name).toBe("Enter a name for this library.");
  });
});
