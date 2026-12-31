import { aRuleTester } from "@ValenceLint/oxlint/aRuleTester";
import { displayName } from "@ValenceLint/oxlint/displayName";

const ruleTester = aRuleTester();

ruleTester.run("display-name", displayName, {
  valid: [
    {
      filename: "a/Card.tsx",
      code: 'const Card = () => null; Card.displayName = "Card"; export { Card };',
    },
    {
      filename: "a/Boundary.tsx",
      code: 'class Boundary { static displayName = "Boundary"; } export { Boundary };',
    },
    { filename: "a/EXAMPLES.tsx", code: "const EXAMPLES = []; export { EXAMPLES };" },
    { filename: "a/fadeIn.tsx", code: "const fadeIn = {}; export { fadeIn };" },
    { filename: "a/Card.test.tsx", code: "const Card = () => null; export { Card };" },
    { filename: "a/Card.ts", code: "const Card = {}; export { Card };" },
  ],
  invalid: [
    {
      filename: "a/Card.tsx",
      code: "const Card = () => null; export { Card };",
      errors: [{ messageId: "missing" }],
    },
    {
      filename: "a/Card.tsx",
      code: 'const Card = () => null; Card.displayName = "Tile"; export { Card };',
      errors: [{ messageId: "missing" }],
    },
    {
      filename: "a/Card.tsx",
      code: 'const Card = () => null; const Tile = () => null; Tile.displayName = "Card"; export { Card };',
      errors: [{ messageId: "missing" }],
    },
  ],
});
