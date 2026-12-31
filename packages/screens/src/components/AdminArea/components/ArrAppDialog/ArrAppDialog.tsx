import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useEffect, useMemo, useRef, useState } from "react";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { arrAppFormSchema } from "@ValenceScreens/components/AdminArea/components/ArrAppDialog/arrAppFormSchema";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { addArrApp, changeArrApp, tryArrApp } from "@ValenceClient/requests/fetchArrApps";
import { ARR_APP_KINDS } from "@ValenceContracts/schemas/ArrApp";
import { ARR_APP_NAMES } from "@ValenceScreens/components/AdminArea/ARR_APP_NAMES";
import { TryItButton } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton";
import {
  USUAL_ADDRESSES,
  arrAppFormFor,
  choosingArrKind,
} from "@ValenceScreens/components/AdminArea/components/ArrAppDialog/readArrAppForm";
import type { TryVerdict } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types";
import type { ArrAppForm } from "@ValenceScreens/components/AdminArea/components/ArrAppDialog/readArrAppForm";
import type { ArrAppDialogProps } from "@ValenceScreens/components/AdminArea/components/ArrAppDialog/ArrAppDialog.types";

const KINDS = ARR_APP_KINDS.map((kind) => ({ id: kind, label: ARR_APP_NAMES[kind] }));

const ARR_APP_FORM_KEYS = [
  "kind",
  "name",
  "url",
  "apiKey",
  "remotePath",
  "localPath",
  "isEnabled",
] as const;

/**
 * Connects a Radarr, Sonarr, Lidarr or Prowlarr, or changes one already connected: where it is,
 * its API key, and where its library is as it sees it and as Valence does, which can be tried
 * before it is saved — a key is never shown back, and leaving it empty keeps the one it has.
 *
 * Only the latest try for the app showing is told: one still answering when another app is opened,
 * or when it is tried again, says nothing, so no app is shown another's version.
 *
 * It starts afresh each time it opens, so adding another never opens on the last one added, its
 * credentials included.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param app - The app being changed, or null to connect one.
 * @param onClose - Called when it is dismissed.
 * @param onSaved - Called with the app as kept.
 */
const ArrAppDialog = ({ isOpen, app, onClose, onSaved }: ArrAppDialogProps) => {
  const schema = useMemo(() => arrAppFormSchema(app?.hasApiKey === true), [app]);
  const [shownFor, setShownFor] = useState(app);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [problem, setProblem] = useState<string | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const [verdict, setVerdict] = useState<TryVerdict>(null);
  const [version, setVersion] = useState<string | null>(null);
  const latestTry = useRef<object | null>(null);
  const showing = useRef(app);
  const [session, setSession] = useState(0);
  const sessionNow = useRef(session);

  const form = useZodForm(schema, arrAppFormFor(app, ARR_APP_NAMES), async (draft) => {
    setProblem(null);

    const { value, refusal } = await (app === null
      ? addArrApp(draft)
      : changeArrApp(app.id, draft));

    if (value === null) {
      return refusal?.message ?? t("common.thatCouldNotBeSaved");
    }

    worked(
      app === null
        ? t("common.addedName", { name: value.name })
        : t("common.savedName", { name: value.name }),
    );
    onSaved(value);
    onClose();

    return null;
  });
  const values = form.values;

  useEffect(() => {
    showing.current = app;
  }, [app]);

  useEffect(() => {
    sessionNow.current = session;
  }, [session]);

  const isJustOpened = isOpen && !wasOpen;

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
  }

  if (shownFor !== app || isJustOpened) {
    setShownFor(app);
    form.reset(arrAppFormFor(app, ARR_APP_NAMES));
    setProblem(null);
    setVerdict(null);
    setVersion(null);
    setIsTrying(false);
    setSession((was) => was + 1);
  }

  const change = (next: Partial<ArrAppForm>) => {
    for (const key of ARR_APP_FORM_KEYS) {
      const given = next[key];

      if (given !== undefined) {
        form.set(key, given);
      }
    }

    setVerdict(null);
    setProblem(null);
  };

  const tryIt = () => {
    const draft = form.check();

    if (draft === null) {
      return;
    }

    setIsTrying(true);
    setVerdict(null);
    setProblem(null);

    const thisTry = {};
    const isLatest = () =>
      latestTry.current === thisTry && showing.current === app && sessionNow.current === session;

    latestTry.current = thisTry;

    void tryArrApp(draft, app?.id)
      .then(({ value, refusal }) => {
        if (!isLatest()) {
          return;
        }

        setVerdict(value?.isWorking === true ? "working" : "failing");
        setVersion(value?.version ?? null);
        setProblem(
          value === null
            ? (refusal?.message ?? t("common.itCouldNotBeTried"))
            : value.isWorking
              ? null
              : (translateMessageIfAny(value.problem) ?? t("common.itDidNotAnswer")),
        );
      })
      .finally(() => {
        if (isLatest()) {
          setIsTrying(false);
        }
      });
  };

  const isWorking = isTrying || form.isSubmitting;

  const title =
    app === null
      ? t("screens.adminArea.arrAppDialog.connectAnApp")
      : t("common.changeName", { name: app.name });

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {t("screens.adminArea.arrAppDialog.keepTheAppsYouAlreadyRun")}
        </DialogSubtitle>
      </DialogHeader>

      <Form
        aria-label={title}
        onSubmit={form.submit}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              {app === null ? (
                <ToggleGroup
                  label={t("screens.adminArea.arrAppDialog.app")}
                  size="sm"
                  value={values.kind}
                  onValueChange={(next) => {
                    const chosen = KINDS.find((one) => one.id === next);

                    if (chosen !== undefined) {
                      change(choosingArrKind(values, chosen.id, ARR_APP_NAMES));
                    }
                  }}
                >
                  {KINDS.map((kind) => (
                    <Toggle key={kind.id} value={kind.id}>
                      {kind.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
              ) : null}

              <Field label={t("common.name")} error={form.text("name").error}>
                <Input {...form.text("name")} placeholder={ARR_APP_NAMES[values.kind]} required />
              </Field>

              <Switch
                label={
                  values.kind === "prowlarr"
                    ? t("screens.adminArea.arrAppDialog.keepItsIndexersInStep")
                    : t("screens.adminArea.arrAppDialog.handItRequests")
                }
                checked={values.isEnabled}
                onCheckedChange={() => {
                  change({ isEnabled: !values.isEnabled });
                }}
              />
            </div>

            <Section title={t("common.connection")}>
              <div className="flex flex-col gap-4">
                <Field
                  label={t("common.address")}
                  error={form.text("url").error}
                  description={t("screens.adminArea.arrAppDialog.whereTheRequestsServiceReachesIt")}
                >
                  <Input
                    type="url"
                    {...form.text("url")}
                    placeholder={USUAL_ADDRESSES[values.kind]}
                    required
                  />
                </Field>

                <Field
                  label={t("common.aPIKey")}
                  error={form.text("apiKey").error}
                  description={
                    app?.hasApiKey === true
                      ? t("screens.adminArea.indexerDialog.aKeyIsKeptTypeA")
                      : t("screens.adminArea.arrAppDialog.itIsUnderSettingsGeneral")
                  }
                >
                  <Input type="password" {...form.text("apiKey")} autoComplete="off" />
                </Field>
              </div>
            </Section>

            {values.kind === "prowlarr" ? null : (
              <Section title={t("screens.adminArea.arrAppDialog.whereItsLibraryIs")}>
                <div
                  role="group"
                  aria-label={t("screens.adminArea.arrAppDialog.mapItsFoldersOntoValences")}
                  className="flex flex-col gap-3"
                >
                  <p className="font-body text-sm text-muted">
                    {t("screens.adminArea.arrAppDialog.onlyWhereTheAppAndValence")}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label={t("screens.adminArea.arrAppDialog.asTheAppSeesIt")}
                      error={form.text("remotePath").error}
                    >
                      <Input {...form.text("remotePath")} placeholder="/movies" />
                    </Field>

                    <Field
                      label={t("screens.adminArea.downloadClientDialog.asValenceSeesIt")}
                      error={form.text("localPath").error}
                    >
                      <Input {...form.text("localPath")} placeholder="/media/Films" />
                    </Field>
                  </div>
                </div>
              </Section>
            )}

            <p role="status" className="sr-only">
              {verdict !== "working"
                ? ""
                : version === null
                  ? t("screens.adminArea.downloadClientDialog.itAnsweredAndIsWorking")
                  : t("screens.adminArea.downloadClientDialog.itAnsweredAndIsVersion", { version })}
            </p>
          </div>
        </DialogContent>

        <DialogFooter
          note={problem ?? form.problem ?? undefined}
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: app === null ? t("common.connect") : t("common.save"),
            submit: true,
            loading: form.isSubmitting,
            disabled: isTrying,
          }}
        >
          <TryItButton isTrying={isTrying} verdict={verdict} isDisabled={isWorking} onTry={tryIt} />
        </DialogFooter>
      </Form>
    </Dialog>
  );
};

ArrAppDialog.displayName = "ArrAppDialog";

export { ArrAppDialog };
