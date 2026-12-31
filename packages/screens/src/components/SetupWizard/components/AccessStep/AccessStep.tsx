import { useId } from "react";
import { Alert as AlertIcon, Lock as LockIcon, Unlock as UnlockIcon } from "@keyline-icons/react";
import { Button } from "@ValenceUI/Button";
import { Callout } from "@ValenceUI/Callout";
import { Icon } from "@ValenceUI/Icon";
import { Switch } from "@ValenceUI/Switch";
import { Link } from "@ValenceUI/Link";
import { t } from "@ValenceI18n/t";
import { SetupStepFrame } from "@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";
import { TELEMETRY_DOCS } from "@ValenceScreens/admin/TELEMETRY_DOCS";
import { OriginList } from "@ValenceScreens/components/OriginList/OriginList";
import type { AccessStepProps } from "@ValenceScreens/components/SetupWizard/components/AccessStep/AccessStep.types";

/**
 * How the server is reached: each address people open Valence on, offered from what this browser
 * reached it by and added or taken away one at a time, and whether it is served over HTTPS, which
 * decides whether its sign-in cookies are marked secure. Going on from here makes the administrator.
 *
 * @param detectedOrigin - The address this browser reached Valence on.
 * @param suggestedOrigins - The addresses worth offering.
 * @param origins - The addresses trusted so far.
 * @param onOriginsChange - Told as they change.
 * @param cookieSecure - Whether it is served over HTTPS.
 * @param onCookieSecureChange - Told as that changes.
 * @param sharesUsageStatistics - Whether the server is to send its one anonymous report a day.
 * @param onSharesUsageStatisticsChange - Told as that changes.
 * @param isTelemetryOffByEnvironment - Whether the environment forbids sending it anyway.
 * @param isCreating - Whether the administrator is being made.
 * @param problem - Why making them failed, where it did.
 * @param onBack - Told to go back to the account.
 * @param onCreate - Told to make the administrator.
 */
const AccessStep = ({
  detectedOrigin,
  suggestedOrigins,
  origins,
  onOriginsChange,
  cookieSecure,
  onCookieSecureChange,
  sharesUsageStatistics,
  onSharesUsageStatisticsChange,
  isTelemetryOffByEnvironment,
  isCreating,
  problem,
  onBack,
  onCreate,
}: AccessStepProps) => {
  const explanationId = useId();
  const statisticsId = useId();
  const isPlainHere = detectedOrigin.startsWith("http://");

  return (
    <SetupStepFrame
      title={t("common.access")}
      lead={t("screens.setupWizard.accessStep.valenceOnlyAcceptsSignInsFrom")}
      back={
        <Button variant="ghost" disabled={isCreating} onClick={onBack}>
          {t("common.back")}
        </Button>
      }
      actions={
        <Button
          variant="confirm"
          size="lg"
          isLoading={isCreating}
          disabled={origins.length === 0}
          onClick={onCreate}
        >
          {t("screens.setupWizard.accessStep.createMyAccount")}
        </Button>
      }
    >
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-text">
          {t("screens.setupWizard.trustedOrigins")}
        </h2>

        <OriginList
          origins={origins}
          onOriginsChange={onOriginsChange}
          suggestedOrigins={suggestedOrigins}
          browserOrigin={detectedOrigin}
        />
      </section>

      <section className="flex flex-col gap-2">
        <Switch
          label={t("screens.setupWizard.thisServerIsReachedOverHTTPS")}
          isOn={cookieSecure}
          onToggle={() => {
            onCookieSecureChange(!cookieSecure);
          }}
          describedBy={explanationId}
        />

        <p
          id={explanationId}
          className="flex items-start gap-2 text-sm leading-relaxed text-text-muted"
        >
          <Icon of={cookieSecure ? LockIcon : UnlockIcon} size={16} className="mt-0.5 shrink-0" />
          {cookieSecure
            ? t("screens.setupWizard.secureCookiesWillBeUsedLogin")
            : t("screens.setupWizard.cookiesWillNotBeMarkedSecure")}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <Switch
          label={t("common.shareAnonymousUsageStatistics")}
          isOn={sharesUsageStatistics && !isTelemetryOffByEnvironment}
          disabled={isTelemetryOffByEnvironment}
          onToggle={() => {
            onSharesUsageStatisticsChange(!sharesUsageStatistics);
          }}
          describedBy={statisticsId}
        />

        <p id={statisticsId} className="text-sm leading-relaxed text-text-muted">
          {isTelemetryOffByEnvironment ? (
            t("common.anonymousStatisticsAreTurnedOffByTheEnvironment")
          ) : (
            <Sentence
              words="screens.setupWizard.accessStep.onceADayValenceSendsAFewAnonymousCountsLink"
              fillings={{
                link: <Link href={TELEMETRY_DOCS}>{t("common.whatIsSentAndWhy")}</Link>,
              }}
            />
          )}
        </p>
      </section>

      {cookieSecure && isPlainHere ? (
        <Callout
          tone="warning"
          icon={AlertIcon}
          title={t("screens.setupWizard.accessStep.thisBrowserReachedItOverPlainHttp")}
        >
          {t("screens.setupWizard.accessStep.signingInHereStopsWorking")}
        </Callout>
      ) : null}

      {problem === null ? null : (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      )}
    </SetupStepFrame>
  );
};

AccessStep.displayName = "AccessStep";

export { AccessStep };
