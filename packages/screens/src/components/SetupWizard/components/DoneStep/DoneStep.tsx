import { motion, useReducedMotionConfig } from "motion/react";
import { Alert as AlertIcon, Check as CheckIcon, Minus as MinusIcon } from "@keyline-icons/react";
import { Callout } from "@ValenceUI/Callout";
import { Icon } from "@ValenceUI/Icon";
import { revealItemVariants, staggerVariants } from "@ValenceUI/animations/reveal";
import { cn } from "@ValenceUI/cn";
import { t } from "@ValenceI18n/t";
import { WelcomeToValence } from "@ValenceScreens/components/WelcomeToValence/WelcomeToValence";
import type { DoneStepProps } from "@ValenceScreens/components/SetupWizard/components/DoneStep/DoneStep.types";

/**
 * The end of setting up, drawn as every first sign-in ends, with the household's name back at them,
 * and under it what came of setting up: the account, the addresses trusted, the catalogue key, the libraries and
 * anything imported, each said as done or as left for later, and the way into Valence. Where
 * the HTTPS choice needs the server started again, it says so before anybody finds out the hard way.
 *
 * @param username - The administrator's username, where this visit made it.
 * @param origins - The addresses trusted, where this visit set them.
 * @param hasCatalogueKey - Whether a catalogue key is set, where that is known.
 * @param libraryCount - How many libraries there are.
 * @param imported - What came across from another server, where that was asked.
 * @param restartRequired - Whether the server must be started again for the HTTPS choice to hold.
 * @param onFinish - Told to close setup and open Valence.
 */
const DoneStep = ({
  username,
  origins,
  hasCatalogueKey,
  libraryCount,
  imported,
  restartRequired,
  onFinish,
}: DoneStepProps) => {
  const prefersReducedMotion = useReducedMotionConfig();

  const lines: { id: string; isDone: boolean; text: string }[] = [
    ...(username === null
      ? []
      : [
          {
            id: "account",
            isDone: true,
            text: t("screens.setupWizard.doneStep.yourAccountUsername", { username }),
          },
        ]),
    ...(origins.length === 0
      ? []
      : [
          {
            id: "access",
            isDone: true,
            text: t("screens.setupWizard.doneStep.countTrustedAddresses", {
              count: origins.length,
            }),
          },
        ]),
    ...(hasCatalogueKey === null
      ? []
      : [
          {
            id: "catalogue",
            isDone: hasCatalogueKey,
            text: hasCatalogueKey
              ? t("screens.setupWizard.doneStep.aCatalogueKeyIsSet")
              : t("screens.setupWizard.doneStep.noCatalogueKeyYet"),
          },
        ]),
    {
      id: "libraries",
      isDone: libraryCount > 0,
      text:
        libraryCount > 0
          ? t("common.count.libraries", { count: libraryCount })
          : t("screens.setupWizard.doneStep.noLibrariesYet"),
    },
    ...(imported === null
      ? []
      : [
          {
            id: "import",
            isDone: true,
            text:
              imported === "server"
                ? t("screens.setupWizard.doneStep.importedFromYourOldServer")
                : imported === "requests"
                  ? t("screens.setupWizard.doneStep.yourRequestingAppsAreConnected")
                  : t("screens.setupWizard.doneStep.startedFresh"),
          },
        ]),
  ];

  return (
    <WelcomeToValence name={t("common.valence")} onFinished={onFinish}>
      <div className="flex flex-col gap-5">
        <motion.ul
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          className="flex flex-col"
        >
          {lines.map((line, index) => (
            <motion.li
              key={line.id}
              custom={index}
              variants={revealItemVariants(prefersReducedMotion)}
              className="flex items-center gap-3 border-b border-[var(--surface-line)] py-2.5 last:border-b-0"
            >
              <Icon
                of={line.isDone ? CheckIcon : MinusIcon}
                size={16}
                {...(line.isDone ? {} : { tone: "muted" as const })}
              />

              <span className={cn("text-sm", line.isDone ? "text-text" : "text-text-muted")}>
                {line.text}
              </span>
            </motion.li>
          ))}
        </motion.ul>

        {restartRequired ? (
          <Callout
            tone="warning"
            icon={AlertIcon}
            title={t("screens.setupWizard.doneStep.startValenceAgain")}
          >
            {t("screens.setupWizard.doneStep.theHttpsChoiceHoldsOnceItStartsAgain")}
          </Callout>
        ) : null}
      </div>
    </WelcomeToValence>
  );
};

DoneStep.displayName = "DoneStep";

export { DoneStep };
