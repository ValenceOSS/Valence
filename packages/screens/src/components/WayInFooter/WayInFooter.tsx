import { useQuery } from "@tanstack/react-query";
import { describeTheBuild } from "@ValenceClient/about/describeTheBuild";
import { theBuildInfo } from "@ValenceClient/about/theBuildInfo";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { t } from "@ValenceI18n/t";

const YEAR = new Date().getFullYear();

/**
 * The foot of a way-in form: who makes Valence, then which build this is and what the server runs.
 */
const WayInFooter = () => {
  const server = useQuery(aboutQueries.server());
  const build = describeTheBuild(theBuildInfo(), server.data ?? null);

  return (
    <footer className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-center text-sm text-muted">
      <span>{t("ui.siteFooter.copyright", { year: YEAR.toString() })}</span>
      {build === null ? null : <span>{build}</span>}
    </footer>
  );
};

WayInFooter.displayName = "WayInFooter";

export { WayInFooter };
