import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { nameOfAccel } from "@ValenceScreens/admin/nameOfAccel";
import type { HardwareTestReport } from "@ValenceContracts/schemas/HardwareTestReport";
import type { HardwareTestResultProps } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/HardwareTestResult/HardwareTestResult.types";
import { t } from "@ValenceI18n/t";

/**
 * Says plainly what a test found: whether the hardware decoded and encoded, how fast, and why it
 * fell back to software where it did.
 *
 * @param report - What the hardware did.
 * @returns The result, as a callout.
 */
const Outcome = ({ report }: { report: HardwareTestReport }) => {
  const softwareSpeed =
    report.softwareSpeed === null ? null : (
      <p>
        {t("screens.adminArea.hardwareTest.softwareSpeed", {
          speed: report.softwareSpeed.toString(),
        })}
      </p>
    );

  if (report.accel === "none") {
    return (
      <Alert tone="warning" title={t("screens.adminArea.hardwareTest.inSoftware")}>
        <p>{t("screens.adminArea.hardwareTest.noHardwareEncoder")}</p>
        {softwareSpeed}
      </Alert>
    );
  }

  if (!report.encodesOnDevice) {
    return (
      <Alert
        tone="error"
        title={t("screens.adminArea.hardwareTest.fellBack", {
          backend: nameOfAccel(report.accel),
        })}
      >
        {report.reason === null ? null : <p className="font-mono text-xs">{report.reason}</p>}
        {softwareSpeed}
      </Alert>
    );
  }

  return (
    <Alert
      tone="quiet"
      title={t("screens.adminArea.hardwareTest.isWorking", {
        backend: nameOfAccel(report.accel),
      })}
    >
      <ul className="flex flex-col gap-0.5">
        <li>
          {report.decodesOnDevice === true
            ? t("screens.adminArea.hardwareTest.decodedOnDevice")
            : t("screens.adminArea.hardwareTest.decodedInSoftware")}
        </li>
        <li>{t("screens.adminArea.hardwareTest.encodedWith", { encoder: report.encoder })}</li>
        {report.speed === null ? null : (
          <li>{t("screens.adminArea.hardwareTest.speed", { speed: report.speed.toString() })}</li>
        )}
        {report.softwareSpeed === null ? null : (
          <li>
            {t("screens.adminArea.hardwareTest.softwareSpeed", {
              speed: report.softwareSpeed.toString(),
            })}
          </li>
        )}
      </ul>
    </Alert>
  );
};

Outcome.displayName = "Outcome";

/**
 * What trying the hardware found, set beneath the hardware setting once a test has run: whether it
 * decoded and encoded on the device and how fast, why it fell back to software, or that the test
 * itself could not run.
 *
 * @param report - What the hardware did, or nothing where no test has answered.
 * @param hasFailed - Whether the test could not run at all.
 */
const HardwareTestResult = ({ report, hasFailed }: HardwareTestResultProps) =>
  report === null && !hasFailed ? null : (
    <div className="pb-4" aria-live="polite">
      {report === null ? (
        <Alert tone="error" title={t("screens.adminArea.hardwareTest.couldNotTest")} />
      ) : (
        <Outcome report={report} />
      )}
    </div>
  );

HardwareTestResult.displayName = "HardwareTestResult";

export { HardwareTestResult };
