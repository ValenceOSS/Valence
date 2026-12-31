import { useEffect, useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { changePlugin } from "@ValenceClient/plugins/changePlugin";
import { CopyableAddress } from "@ValenceScreens/components/CopyableAddress/CopyableAddress";
import type { PluginSettingsDialogProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginSettingsDialog/PluginSettingsDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * A plugin's settings, such as the keys it signs in to another service with. A secret is never shown
 * again once saved: its field starts empty, says whether one is set, and only what is typed into it
 * is sent, so leaving it alone keeps what the server holds. A setting whose help names where its
 * value comes from links there, under the help, so it can be opened rather than typed in.
 *
 * @param plugin - The plugin, or nothing while the dialog is shut.
 * @param redirectUri - Where outside services send somebody back to after they connect an account,
 *   shown to copy for a plugin that connects them.
 * @param onClose - Told it was dismissed.
 * @param onSaved - Told the settings were saved.
 */
const PluginSettingsDialog = ({
  plugin,
  redirectUri,
  onClose,
  onSaved,
}: PluginSettingsDialogProps) => {
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setValues(
      Object.fromEntries(
        (plugin?.settings ?? []).map((setting) => [
          setting.id,
          setting.kind === "toggle"
            ? setting.value === true
            : setting.kind === "secret"
              ? ""
              : typeof setting.value === "string" || typeof setting.value === "number"
                ? String(setting.value)
                : "",
        ]),
      ),
    );
  }, [plugin]);

  return (
    <Dialog
      label={t("screens.pluginsPanel.pluginSettingsDialog.pluginSettings")}
      open={plugin !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      {plugin === null ? null : (
        <>
          <DialogHeader closeLabel={t("common.close")}>
            <DialogTitle>{t("common.nameSettings", { name: plugin.name })}</DialogTitle>
          </DialogHeader>

          <Form
            aria-label={t("common.nameSettings", { name: plugin.name })}
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();

              const settings = Object.fromEntries(
                plugin.settings
                  .filter((setting) => setting.kind !== "secret" || values[setting.id] !== "")
                  .map((setting) => {
                    const value = values[setting.id] ?? "";

                    return [
                      setting.id,
                      (setting.kind === "number" || setting.kind === "select") && value === ""
                        ? null
                        : setting.kind === "number"
                          ? Number(value)
                          : value,
                    ];
                  }),
              );

              setIsSaving(true);

              void changePlugin(plugin.id, { settings })
                .then(() => {
                  worked(
                    t("screens.pluginsPanel.pluginSettingsDialog.savedNameSSettings", {
                      name: plugin.name,
                    }),
                  );
                  onSaved();
                })
                .catch((problem: Error) => {
                  failed(problem.message);
                })
                .finally(() => {
                  setIsSaving(false);
                });
            }}
          >
            <DialogContent>
              <div className="flex flex-col gap-4">
                {redirectUri === null ||
                !plugin.permissions.some((permission) => permission.kind === "accounts") ? null : (
                  <CopyableAddress
                    title={t("screens.pluginsPanel.pluginSettingsDialog.redirectAddress")}
                    detail={t(
                      "screens.pluginsPanel.pluginSettingsDialog.giveThisToEachServiceWhen",
                    )}
                    address={redirectUri}
                  />
                )}

                {plugin.webhooks.map((hook) => (
                  <CopyableAddress
                    key={hook.id}
                    title={hook.title}
                    detail={t(
                      "screens.pluginsPanel.pluginSettingsDialog.giveThisWebhookAddressToThe",
                    )}
                    address={hook.url}
                  />
                ))}

                {plugin.settings.map((setting) => {
                  const value = values[setting.id];
                  const link =
                    setting.link === null ? null : (
                      <Link
                        href={setting.link.url}
                        newTabText={t("common.opensInANewTab")}
                        className="self-start text-xs"
                      >
                        {setting.link.label}
                      </Link>
                    );

                  if (setting.kind === "select") {
                    return (
                      <div key={setting.id} className="flex flex-col gap-1">
                        <Field
                          label={setting.label}
                          {...(setting.help === null ? {} : { description: setting.help })}
                        >
                          <Select
                            value={typeof value === "string" ? value : ""}
                            onValueChange={(next) => {
                              setValues((was) => ({ ...was, [setting.id]: next ?? "" }));
                            }}
                          >
                            <SelectItem value="">
                              {t("screens.pluginsPanel.pluginSettingsDialog.notChosen")}
                            </SelectItem>
                            {setting.options.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </Field>

                        {link}
                      </div>
                    );
                  }

                  const limits =
                    setting.kind !== "number"
                      ? null
                      : setting.min !== null && setting.max !== null
                        ? t("screens.pluginsPanel.pluginSettingsDialog.fromMinToMax", {
                            min: String(setting.min),
                            max: String(setting.max),
                          })
                        : setting.min !== null
                          ? t("screens.pluginsPanel.pluginSettingsDialog.minOrMore", {
                              min: String(setting.min),
                            })
                          : setting.max !== null
                            ? t("screens.pluginsPanel.pluginSettingsDialog.maxOrLess", {
                                max: String(setting.max),
                              })
                            : null;
                  const description = [setting.help, limits]
                    .filter((part) => part !== null)
                    .join(" ");

                  return setting.kind === "toggle" ? (
                    <div key={setting.id} className="flex flex-col gap-1">
                      <Switch
                        label={setting.label}
                        {...(setting.help === null ? {} : { description: setting.help })}
                        checked={value === true}
                        onCheckedChange={(isOn) => {
                          setValues((was) => ({ ...was, [setting.id]: isOn }));
                        }}
                      />

                      {link}
                    </div>
                  ) : (
                    <div key={setting.id} className="flex flex-col gap-1">
                      <Field label={setting.label} {...(description === "" ? {} : { description })}>
                        <Input
                          type={
                            setting.kind === "secret"
                              ? "password"
                              : setting.kind === "number"
                                ? "number"
                                : setting.kind === "address"
                                  ? "url"
                                  : "text"
                          }
                          {...(setting.kind === "number" ? { inputMode: "decimal" as const } : {})}
                          autoComplete={setting.kind === "secret" ? "new-password" : "off"}
                          value={typeof value === "string" ? value : ""}
                          {...(setting.kind === "secret" && setting.isSet
                            ? {
                                placeholder: t(
                                  "screens.pluginsPanel.pluginSettingsDialog.savedTypeToReplaceIt",
                                ),
                              }
                            : {})}
                          {...(setting.kind === "address"
                            ? {
                                placeholder: t(
                                  "screens.pluginsPanel.pluginSettingsDialog.anAddressOnYourNetwork",
                                ),
                              }
                            : {})}
                          onValueChange={(next) => {
                            setValues((was) => ({ ...was, [setting.id]: next }));
                          }}
                        />
                      </Field>

                      {link}
                    </div>
                  );
                })}
              </div>
            </DialogContent>

            <DialogFooter
              dismiss={{ label: t("common.cancel"), onChoose: onClose }}
              confirm={{
                label: t("common.save"),
                loading: isSaving,
                submit: true,
              }}
            />
          </Form>
        </>
      )}
    </Dialog>
  );
};

PluginSettingsDialog.displayName = "PluginSettingsDialog";

export { PluginSettingsDialog };
