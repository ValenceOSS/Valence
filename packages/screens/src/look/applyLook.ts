import { accentStyleOf } from "@ValenceScreens/theme/accentStyleOf";
import type { Look } from "@ValenceScreens/look/Look";

const STYLE_ID = "valence-profile-accent";

/**
 * Puts how this device has asked Valence to look on the document: its text size and how much it
 * may see through on the root, where the stylesheet reads them, and the profile's colour as the
 * accent in a sheet of its own. That sheet outranks the server's brand, so a profile that asked
 * for its own colour gets it whichever arrived first. A default is taken off rather than written,
 * so the stylesheet's own answer stands.
 *
 * @param look - How to look.
 * @param doc - The document to draw on.
 */
const applyLook = (look: Look, doc: Document = document): void => {
  const root = doc.documentElement;

  if (look.textSize === "default") {
    delete root.dataset["textSize"];
  } else {
    root.dataset["textSize"] = look.textSize;
  }

  if (look.transparency === "system") {
    delete root.dataset["transparency"];
  } else {
    root.dataset["transparency"] = look.transparency;
  }

  const sheet = doc.getElementById(STYLE_ID);

  if (look.accent === null) {
    sheet?.remove();

    return;
  }

  const kept = sheet ?? doc.head.appendChild(doc.createElement("style"));

  kept.id = STYLE_ID;
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a stylesheet, not words anybody reads
  kept.textContent = `:root:root{${accentStyleOf(look.accent)}}`;
};

export { applyLook };
