import { Link } from "@ValenceLabs/core/components/Link/Link";
import type { HandedToNoteProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/HandedToNote/HandedToNote.types";
import { t } from "@ValenceI18n/t";

/**
 * Says a title is handled by a connected app — which searches, downloads and imports it while
 * Valence follows what it does — with a link to its page there, where the app's address is known.
 *
 * @param handedTo - The app it was handed to.
 */
const HandedToNote = ({ handedTo }: HandedToNoteProps) => (
  <section
    aria-label={t("screens.adminArea.titlePage.handedToNote.handledByName", {
      name: handedTo.appName,
    })}
    className="flex flex-col gap-2 rounded-2xl border border-line bg-raised p-5 sm:flex-row sm:items-center"
  >
    <p className="flex-1 text-sm text-text">
      {t("screens.adminArea.titlePage.handedToNote.nameSearchesDownloadsAndImports", {
        name: handedTo.appName,
      })}
    </p>

    {handedTo.link === null ? null : (
      <Link
        href={handedTo.link}
        newTabText={t("common.opensInANewTab")}
        className="text-sm font-medium text-accent"
      >
        {t("screens.adminArea.titlePage.handedToNote.openInName", { name: handedTo.appName })}
      </Link>
    )}
  </section>
);

HandedToNote.displayName = "HandedToNote";

export { HandedToNote };
