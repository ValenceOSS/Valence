import { aRuleTester } from "@ValenceLint/oxlint/aRuleTester";
import { noRelativeImports } from "@ValenceLint/oxlint/noRelativeImports";

const ruleTester = aRuleTester();
const errors = [{ messageId: "relative" }];

ruleTester.run("no-relative-imports", noRelativeImports, {
  valid: [
    { code: 'import { cn } from "@ValenceLabs/core/lib/cn";' },
    { code: 'import { z } from "zod";' },
    { code: 'import { Schema } from "#dialect/Schema";' },
    { code: 'const page = new URL("./page.html", import.meta.url);' },
    { code: 'remove("../elsewhere");' },
  ],
  invalid: [
    { code: 'import { Button } from "./Button";', errors },
    { code: 'import type { ButtonProps } from "../Button.types";', errors },
    { code: 'import "./Button.css";', errors },
    { code: 'export { Button } from "./Button";', errors },
    { code: 'export * from "./Button";', errors },
    { code: 'await import("./Button");', errors },
    { code: 'type Button = typeof import("./Button");', errors },
    { code: 'vi.mock("./Button", () => ({}));', errors },
    { code: 'jest.requireActual("./Button");', errors },
    { code: 'tsImport("./Button", import.meta.url);', errors },
  ],
});
