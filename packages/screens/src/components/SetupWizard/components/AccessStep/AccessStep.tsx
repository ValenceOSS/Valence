import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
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
  const isPlainHere = detectedOrigin.startsWith("http://");

  return (
    <SetupStepFrame
      title={t("common.access")}
      lead={t("screens.setupWizard.accessStep.valenceOnlyAcceptsSignInsFrom")}
      onBack={onBack}
      isBackDisabled={isCreating}
      actions={
        <Button
          variant="primary"
          morph={false}
          loading={isCreating}
          disabled={origins.length === 0}
          onClick={onCreate}
        >
          {t("screens.setupWizard.accessStep.createMyAccount")}
        </Button>
      }
    >
      <Section title={t("screens.setupWizard.trustedOrigins")}>
        <OriginList
          origins={origins}
          onOriginsChange={onOriginsChange}
          suggestedOrigins={suggestedOrigins}
          browserOrigin={detectedOrigin}
        />
      </Section>

      <Switch
        label={t("screens.setupWizard.thisServerIsReachedOverHTTPS")}
        description={
          cookieSecure
            ? t("screens.setupWizard.secureCookiesWillBeUsedLogin")
            : t("screens.setupWizard.cookiesWillNotBeMarkedSecure")
        }
        checked={cookieSecure}
        onCheckedChange={onCookieSecureChange}
      />

      {isTelemetryOffByEnvironment ? null : (
        <div className="flex flex-col gap-2">
          <Switch
            label={t("common.shareAnonymousUsageStatistics")}
            checked={sharesUsageStatistics}
            onCheckedChange={onSharesUsageStatisticsChange}
          />

          <p className="text-sm text-muted">
            <Sentence
              words="screens.setupWizard.accessStep.onceADayValenceSendsAFewAnonymousCountsLink"
              fillings={{
                link: <Link href={TELEMETRY_DOCS}>{t("common.whatIsSentAndWhy")}</Link>,
              }}
            />
          </p>
        </div>
      )}

      {cookieSecure && isPlainHere ? (
        <Alert
          tone="warning"
          title={t("screens.setupWizard.accessStep.thisBrowserReachedItOverPlainHttp")}
        >
          {t("screens.setupWizard.accessStep.signingInHereStopsWorking")}
        </Alert>
      ) : null}

      {problem === null ? null : <Alert tone="error" title={problem} />}
    </SetupStepFrame>
  );
};

AccessStep.displayName = "AccessStep";

export { AccessStep };
