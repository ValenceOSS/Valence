import { definePlugin } from "@oxlint/plugins";
import { bannedSyntax } from "@ValenceLint/oxlint/bannedSyntax";
import { displayName } from "@ValenceLint/oxlint/displayName";
import { logicalSides } from "@ValenceLint/oxlint/logicalSides";
import { neutralQueries } from "@ValenceLint/oxlint/neutralQueries";
import { noAnchoredNames } from "@ValenceLint/oxlint/noAnchoredNames";
import { noComments } from "@ValenceLint/oxlint/noComments";
import { noHardCodedStrings } from "@ValenceLint/oxlint/noHardCodedStrings";
import { noRawColours } from "@ValenceLint/oxlint/noRawColours";
import { noRelativeImports } from "@ValenceLint/oxlint/noRelativeImports";

const valencePlugin = definePlugin({
  meta: { name: "valence" },
  rules: {
    "banned-syntax": bannedSyntax,
    "display-name": displayName,
    "logical-sides": logicalSides,
    "neutral-queries": neutralQueries,
    "no-anchored-names": noAnchoredNames,
    "no-comments": noComments,
    "no-hard-coded-strings": noHardCodedStrings,
    "no-raw-colours": noRawColours,
    "no-relative-imports": noRelativeImports,
  },
});

export { valencePlugin };
