import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { ARR_APP_NAMES } from "@ValenceScreens/components/AdminArea/ARR_APP_NAMES";
import { VALENCE } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/readFulfilmentForm";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { FulfilmentFieldsProps } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/FulfilmentFields/FulfilmentFields.types";
import { t } from "@ValenceI18n/t";

/**
 * Who fulfils a library's requests: Valence itself, searching and downloading as it always has, or
 * a connected Radarr, Sonarr or Lidarr of the kind the library holds, which is then handed each
 * request whole — with the root folder, quality profile and, for Lidarr, metadata profile it uses
 * there, and whether it searches as soon as something is added.
 *
 * @param kind - The kind of app the library's requests can go to.
 * @param apps - Every connected app.
 * @param form - What is chosen.
 * @param onChange - Called with what changed.
 */
const FulfilmentFields = ({ kind, apps, form, onChange }: FulfilmentFieldsProps) => {
  const fitting = apps.filter((app) => app.kind === kind);
  const isHandedOff = form.appId !== VALENCE;
  const choices = useQuery(requestsQueries.arrAppChoices(isHandedOff ? form.appId : null));
  const nothingChosen = t("screens.adminArea.librarySettingsDialog.chooseOne");

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("screens.adminArea.librarySettingsDialog.whoFulfilsRequests")}>
        <Select
          value={form.appId}
          placeholder={nothingChosen}
          onValueChange={(id) => {
            if (id !== null) {
              ((appId) => {
                onChange({
                  appId,
                  rootFolderPath: "",
                  qualityProfileId: "",
                  metadataProfileId: "",
                });
              })(id);
            }
          }}
        >
          {[
            {
              id: VALENCE,
              label: t("common.valence"),
              detail: t(
                "screens.adminArea.librarySettingsDialog.valenceSearchesDownloadsAndFilesIt",
              ),
            },
            ...fitting.map((app) => ({
              id: app.id,
              label: app.name,
              detail: t("screens.adminArea.librarySettingsDialog.kindSearchesDownloadsAndImports", {
                kind: ARR_APP_NAMES[app.kind],
              }),
            })),
          ].map((option) => (
            <SelectItem key={option.id} value={option.id} detail={option.detail}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      </Field>

      {!isHandedOff ? null : choices.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.librarySettingsDialog.theAppsFoldersAndProfilesCould")}
          tryingAgain={choices.isFetching}
          onTryAgain={() => {
            void choices.refetch();
          }}
        />
      ) : choices.isPending ? (
        <Spinner
          label={t("screens.adminArea.librarySettingsDialog.readingTheAppsFoldersAndProfiles")}
          size="sm"
        />
      ) : (
        <>
          <Field label={t("screens.adminArea.librarySettingsDialog.rootFolder")}>
            <Select
              value={form.rootFolderPath}
              placeholder={nothingChosen}
              onValueChange={(id) => {
                if (id !== null) {
                  ((rootFolderPath) => {
                    onChange({ rootFolderPath });
                  })(id);
                }
              }}
            >
              {choices.data.rootFolders
                .map((folder) => ({
                  id: folder.path,
                  label: folder.path,
                  ...(folder.isAccessible
                    ? {}
                    : {
                        detail: t(
                          "screens.adminArea.librarySettingsDialog.theAppCannotReachThisFolder",
                        ),
                      }),
                }))
                .map((option) => (
                  <SelectItem key={option.id} value={option.id} detail={option.detail}>
                    {option.label}
                  </SelectItem>
                ))}
            </Select>
          </Field>

          <Field label={t("screens.adminArea.librarySettingsDialog.qualityProfileInTheApp")}>
            <Select
              value={form.qualityProfileId}
              placeholder={nothingChosen}
              onValueChange={(id) => {
                if (id !== null) {
                  ((qualityProfileId) => {
                    onChange({ qualityProfileId });
                  })(id);
                }
              }}
            >
              {choices.data.qualityProfiles
                .map((profile) => ({
                  id: profile.id.toString(),
                  label: profile.name,
                }))
                .map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
            </Select>
          </Field>

          {kind === "lidarr" ? (
            <Field label={t("screens.adminArea.librarySettingsDialog.metadataProfile")}>
              <Select
                value={form.metadataProfileId}
                placeholder={nothingChosen}
                onValueChange={(id) => {
                  if (id !== null) {
                    ((metadataProfileId) => {
                      onChange({ metadataProfileId });
                    })(id);
                  }
                }}
              >
                {choices.data.metadataProfiles
                  .map((profile) => ({
                    id: profile.id.toString(),
                    label: profile.name,
                  }))
                  .map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
              </Select>
            </Field>
          ) : null}

          <Switch
            label={t("screens.adminArea.librarySettingsDialog.searchAsSoonAsItIsAdded")}
            checked={form.searchesOnAdd}
            onCheckedChange={() => {
              onChange({ searchesOnAdd: !form.searchesOnAdd });
            }}
          />
        </>
      )}
    </div>
  );
};

FulfilmentFields.displayName = "FulfilmentFields";

export { FulfilmentFields };
