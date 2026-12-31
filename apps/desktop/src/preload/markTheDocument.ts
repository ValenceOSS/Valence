import { markTheScroller } from "@ValenceDesktop/preload/markTheScroller";

const MARK = "valenceDesktop";

const PLATFORM = "valencePlatform";

/**
 * Marks a page's root element with what the window is and the theme somebody chose.
 *
 * @param root - The document's root element.
 * @param platform - Which operating system the window is on.
 * @param theme - The theme held on this computer, if one was chosen.
 */
const markTheRoot = (root: HTMLElement, platform: string, theme: string | undefined): void => {
  root.dataset[MARK] = "true";
  root.dataset[PLATFORM] = platform;
  markTheScroller(root, platform);

  if (theme === "light" || theme === "dark") {
    root.dataset["theme"] = theme;
  }
};

/**
 * Marks a document as one this client is showing, as soon as there is a document to mark.
 *
 * A preload script runs before the page it is preloading exists. At that point the document has been
 * created but nothing has been parsed into it, so there is no root element to put anything on:
 * reaching for one throws, and a script that throws here takes everything after it with it — the
 * listeners the window forwards through, and the bridge the pages are handed.
 *
 * So where the root is not there yet it is waited for rather than assumed. It arrives at the very
 * start of parsing, long before anything the server sent has run, which is what this has to beat.
 *
 * The platform is marked alongside, because the window draws its own controls differently on each
 * and the header has to leave room for whichever it drew. So is the chosen theme, so the page paints
 * its own ground in the right colour from its first frame; without it the bare window shows until
 * the stylesheet has loaded, which reads as a flash each time the page is loaded again.
 *
 * @param within - The document to mark.
 * @param platform - Which operating system the window is on.
 * @param theme - The theme held on this computer, if one was chosen.
 */
const markTheDocument = (within: Document, platform: string, theme?: string): void => {
  const root = within.querySelector("html");

  if (root !== null) {
    markTheRoot(root, platform, theme);

    return;
  }

  const waiting = new MutationObserver(() => {
    const arrived = within.querySelector("html");

    if (arrived === null) {
      return;
    }

    markTheRoot(arrived, platform, theme);
    waiting.disconnect();
  });

  waiting.observe(within, { childList: true });
};

export { markTheDocument };
