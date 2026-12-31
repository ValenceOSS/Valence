/* oxlint-disable valence/no-hard-coded-strings -- written to the server's console, which stays English */
const RULE = "=".repeat(72);

/**
 * Draws the setup code so that it stands out from the lines around it on the console.
 *
 * @param code - The setup code.
 * @returns The banner, ready to write.
 */
const drawSetupCodeBanner = (code: string): string =>
  [
    "",
    RULE,
    "  Nobody has an account here yet. To set Valence up, open it in a browser",
    "  and enter this setup code:",
    "",
    `      ${code}`,
    "",
    "  A new code is made each time Valence starts, so only the latest works.",
    RULE,
    "",
    "",
  ].join("\n");

export { drawSetupCodeBanner };
