import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { FileInput } from "@ValenceLabs/core/components/FileInput/FileInput";
import { NumberField } from "@ValenceLabs/core/components/NumberField/NumberField";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { savePreRollSetup } from "@ValenceClient/admin/savePreRollSetup";
import { savePreRollRule } from "@ValenceClient/admin/savePreRollRule";
import { uploadPreRollClip } from "@ValenceClient/admin/uploadPreRollClip";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PreRollClipDialog } from "@ValenceScreens/components/AdminArea/components/PreRollCard/components/PreRollClipDialog/PreRollClipDialog";
import { defaultPreRollRule } from "@ValenceCore/functions/defaultPreRollRule";
import { PRE_ROLL_EXTENSIONS } from "@ValenceContracts/schemas/PreRoll";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { FolderField } from "@ValenceScreens/components/FolderField/FolderField";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import {
  MOST_PRE_ROLL_CLIPS,
  PRE_ROLL_ORDERS,
  PRE_ROLL_PLAYS_BEFORE,
} from "@ValenceContracts/schemas/PreRollSettings";
import { t } from "@ValenceI18n/t";
import type { PreRollChange, PreRollSetup } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollRule } from "@ValenceContracts/schemas/PreRollRule";
import type { PreRollOrder, PreRollPlaysBefore } from "@ValenceContracts/schemas/PreRollSettings";

const TYPING_SETTLES_MS = 700;

const PLAYS_BEFORE_LABELS: Record<PreRollPlaysBefore, string> = {
  films: t("common.films"),
  episodes: t("common.episodes"),
  both: t("screens.adminArea.preRollCard.filmsAndEpisodes"),
};

const PLAYS_BEFORE_CHOICES = PRE_ROLL_PLAYS_BEFORE.map((id) => ({
  id,
  label: PLAYS_BEFORE_LABELS[id],
}));

const ORDER_LABELS: Record<PreRollOrder, string> = {
  shuffle: t("common.shuffle"),
  inOrder: t("screens.adminArea.preRollCard.inTheOrderSet"),
};

/**
 * Reads which of the choices of what pre-roll plays before was picked.
 *
 * @param id - What was picked.
 * @returns The choice, or nothing where it is not one.
 */
const playsBeforeOf = (id: string): PreRollPlaysBefore | null =>
  PRE_ROLL_PLAYS_BEFORE.find((one) => one === id) ?? null;

/**
 * Saves the pre-roll setup and keeps the answer, so how many clips the folder holds is current.
 *
 * @param change - The whole setup to save.
 * @param remember - Keeps what the server answered.
 * @returns Whether it saved.
 */
const saveSetup = (
  change: PreRollChange,
  remember: (setup: PreRollSetup) => void,
): Promise<boolean> =>
  savePreRollSetup(change).then((answer) => {
    if (answer !== null) {
      remember(answer);
    }

    return answer !== null;
  });

/**
 * Pre-roll: short clips from a folder on the server, uploaded here or put there by hand, played
 * around films and episodes. Each setting saves as it is changed, and the folder once the typing
 * stops; each clip has its own switch and rule. Where the folder can't be read or holds no clips
 * every app can play, it says so.
 */
const PreRollCard = () => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.preRollSetup());
  const [editing, setEditing] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const title = t("screens.adminArea.preRollCard.preRoll");
  const setup = asked.data;

  const remember = (answer: PreRollSetup) => {
    cache.setQueryData(adminQueries.preRollSetup().queryKey, answer);
  };

  const words = {
    done: t("screens.adminArea.preRollCard.savedThePreRollSettings"),
    failed: t("screens.adminArea.preRollCard.thePreRollSettingsCouldNotBeSaved"),
  };

  const [choices, changeChoices] = useSavedSetting(
    {
      isOn: setup?.isOn ?? false,
      playsBefore: setup?.playsBefore ?? "films",
      order: setup?.order ?? "shuffle",
      most: setup?.most ?? 1,
    },
    (next) => saveSetup({ ...next, folder: setup?.folder ?? "" }, remember),
    words,
  );

  const [folder, changeFolder] = useSavedSetting(
    setup?.folder ?? "",
    (next) => saveSetup({ ...choices, folder: next }, remember),
    { ...words, delayMs: TYPING_SETTLES_MS },
  );

  if (asked.isError) {
    return (
      <Card title={title}>
        <ErrorState
          size="compact"
          title={t("screens.adminArea.preRollCard.thePreRollSettingsCouldNotBe")}
          tryingAgain={asked.isFetching}
          tryAgainLabel={t("common.tryAgain")}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </Card>
    );
  }

  if (setup === undefined) {
    return (
      <Card title={title}>
        <Spinner
          center="area"
          size="sm"
          label={t("screens.adminArea.preRollCard.readingThePreRollSettings")}
        />
      </Card>
    );
  }

  const isFolderSaved = setup.folder !== "" && folder === setup.folder;
  const folderProblem = !isFolderSaved
    ? null
    : !setup.isFolderReadable
      ? t("error.common.valenceIsNotAllowedToRead")
      : setup.clips.length === 0
        ? t("screens.adminArea.preRollCard.noClipsInThatFolder")
        : null;

  const ruleOf = (rule: PreRollRule | null): PreRollRule =>
    rule ?? defaultPreRollRule(choices.playsBefore);

  const saveRule = async (clipId: string, rule: PreRollRule): Promise<boolean> => {
    const answer = await savePreRollRule(clipId, rule);

    if (answer !== null) {
      remember(answer);
    }

    tellOutcome(words.done, answer === null ? words.failed : null);

    return answer !== null;
  };

  const upload = async (files: File[]) => {
    setIsUploading(true);

    for (const file of files) {
      const answer = await uploadPreRollClip(file);

      if ("setup" in answer) {
        remember(answer.setup);
      }

      tellOutcome(
        t("screens.adminArea.preRollCard.uploadedName", { name: file.name }),
        "setup" in answer ? null : (answer.problem ?? t("common.thatCouldNotBeSaved")),
      );
    }

    setIsUploading(false);
  };

  const edited = setup.clips.find((clip) => clip.id === editing);

  return (
    <Card title={title} padding="none">
      <List inset>
        <ListRow
          title={t("screens.adminArea.preRollCard.playAClipFirst")}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", {
                label: t("screens.adminArea.preRollCard.playAClipFirst"),
              })}
              detail={t("screens.adminArea.preRollCard.playAClipFirstAbout")}
              align="start"
            />
          }
          description={t("screens.adminArea.preRollCard.playAClipFirstDetail")}
        >
          <Switch
            label={t("screens.adminArea.preRollCard.playAClipFirst")}
            hideLabel
            checked={choices.isOn}
            onCheckedChange={() => {
              changeChoices({ ...choices, isOn: !choices.isOn });
            }}
          />
        </ListRow>

        {choices.isOn ? (
          <>
            <ListRow title={t("screens.adminArea.preRollCard.playsBefore")}>
              <ToggleGroup
                label={t("screens.adminArea.preRollCard.playsBefore")}
                value={choices.playsBefore}
                onValueChange={(id) => {
                  const playsBefore = playsBeforeOf(id);

                  if (playsBefore !== null) {
                    changeChoices({ ...choices, playsBefore });
                  }
                }}
              >
                {PLAYS_BEFORE_CHOICES.map((choice) => (
                  <Toggle key={choice.id} value={choice.id}>
                    {choice.label}
                  </Toggle>
                ))}
              </ToggleGroup>
            </ListRow>

            <ListRow
              title={t("screens.observabilityPage.jobHistory.folder")}
              description={
                folderProblem === null ? (
                  t("screens.adminArea.preRollCard.folderDetail")
                ) : (
                  <span className="text-error">{folderProblem}</span>
                )
              }
            >
              <div className="w-80 max-w-full">
                <FolderField
                  label={t("screens.observabilityPage.jobHistory.folder")}
                  isLabelHidden
                  value={folder}
                  onValueChange={changeFolder}
                />
              </div>
            </ListRow>

            <ListRow title={t("common.order")}>
              <ToggleGroup
                label={t("common.order")}
                value={choices.order}
                onValueChange={(id) => {
                  changeChoices({
                    ...choices,
                    order: PRE_ROLL_ORDERS.find((one) => one === id) ?? choices.order,
                  });
                }}
              >
                {PRE_ROLL_ORDERS.map((order) => (
                  <Toggle key={order} value={order}>
                    {ORDER_LABELS[order]}
                  </Toggle>
                ))}
              </ToggleGroup>
            </ListRow>

            <ListRow title={t("screens.adminArea.preRollCard.mostClipsAtOnce")}>
              <NumberField
                label={t("screens.adminArea.preRollCard.mostClipsAtOnce")}
                value={choices.most}
                min={1}
                max={MOST_PRE_ROLL_CLIPS}
                onValueChange={(most) => {
                  changeChoices({ ...choices, most });
                }}
              />
            </ListRow>

            {isFolderSaved && setup.isFolderReadable ? (
              <ListRow title={t("screens.adminArea.preRollCard.addAClip")}>
                <FileInput
                  accept={PRE_ROLL_EXTENSIONS.join(",")}
                  multiple
                  value={[]}
                  loading={isUploading}
                  uploadingText={t("common.upload")}
                  onFilesChange={(files) => {
                    void upload(files);
                  }}
                >
                  {t("common.upload")}
                </FileInput>
              </ListRow>
            ) : null}

            {setup.clips.map((clip) => {
              const rule = ruleOf(clip.rule);
              const name = rule.name === "" ? clip.name : rule.name;

              return (
                <ListRow key={clip.id} title={name}>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="secondary"
                      aria-label={t("common.editName", { name })}
                      onClick={() => {
                        setEditing(clip.id);
                      }}
                    >
                      {t("common.edit")}
                    </Button>
                    <Switch
                      label={t("common.playName", { name })}
                      hideLabel
                      checked={rule.isOn}
                      onCheckedChange={(isOn) => {
                        void saveRule(clip.id, { ...rule, isOn });
                      }}
                    />
                  </div>
                </ListRow>
              );
            })}
          </>
        ) : null}
      </List>

      {edited === undefined ? null : (
        <PreRollClipDialog
          clip={edited}
          rule={ruleOf(edited.rule)}
          onClose={() => {
            setEditing(null);
          }}
          onSave={(rule) => saveRule(edited.id, rule)}
        />
      )}
    </Card>
  );
};

PreRollCard.displayName = "PreRollCard";

export { PreRollCard };
