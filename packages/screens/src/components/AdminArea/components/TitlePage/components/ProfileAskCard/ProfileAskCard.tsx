import { nameOfAskerFor } from "@ValenceClient/requests/nameOfAskerFor";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { ProfileAskCardProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/ProfileAskCard/ProfileAskCard.types";
import { t } from "@ValenceI18n/t";

/**
 * Where a title waits on the operator because somebody asked for it at a higher quality profile
 * than it is being fetched with: who asked for what, and switching to it, keeping what it has, or —
 * for a film — getting both, each version kept at its own profile.
 *
 * @param ask - The later ask.
 * @param currentName - The profile it is being fetched with, where it has one.
 * @param isBusy - Whether a choice is being sent.
 * @param canKeepBoth - Whether both versions can be kept, which only a film can.
 * @param onDecide - Told which way it went.
 */
const ProfileAskCard = ({
  ask,
  currentName,
  isBusy,
  canKeepBoth,
  onDecide,
}: ProfileAskCardProps) => {
  const asked = ask.profileName ?? t("common.aHigherProfile");
  const current = currentName ?? t("common.itsLibrarysProfile");

  return (
    <section
      aria-label={t("screens.adminArea.titlePage.profileAskCard.aHigherQualityAsk")}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:flex-row sm:items-center"
    >
      <p className="flex-1 text-sm text-text">
        {t("screens.adminArea.titlePage.profileAskCard.nameAskedForProfile", {
          name: nameOfAskerFor(ask.asker, null),
          asked,
          current,
        })}
      </p>

      <span className="flex flex-wrap gap-2">
        {canKeepBoth ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={() => {
              onDecide("both");
            }}
          >
            {t("screens.adminArea.titlePage.profileAskCard.getBoth")}
          </Button>
        ) : null}
        <Button
          variant="primary"
          size="sm"
          loading={isBusy}
          onClick={() => {
            onDecide("switch");
          }}
        >
          {t("screens.adminArea.titlePage.profileAskCard.switchToProfile", { profile: asked })}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy}
          onClick={() => {
            onDecide("keep");
          }}
        >
          {t("screens.adminArea.titlePage.profileAskCard.keepProfile", { profile: current })}
        </Button>
      </span>
    </section>
  );
};

ProfileAskCard.displayName = "ProfileAskCard";

export { ProfileAskCard };
