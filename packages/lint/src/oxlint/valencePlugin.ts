import { definePlugin } from "@oxlint/plugins";
import { bannedSyntax } from "./bannedSyntax";
import { displayName } from "./displayName";
import { logicalSides } from "./logicalSides";
import { neutralQueries } from "./neutralQueries";
import { noAnchoredNames } from "./noAnchoredNames";
import { noComments } from "./noComments";
import { noHardCodedStrings } from "./noHardCodedStrings";
import { noRawColours } from "./noRawColours";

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
  },
});

export { valencePlugin };
