import { useState } from "react";
import { Key as KeyFilledIcon, Plus as PlusFilledIcon } from "@keyline-icons/react/fill";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { saveTrustedKeys } from "@ValenceClient/plugins/saveTrustedKeys";
import type { TrustedKey } from "@ValenceContracts/schemas/Plugin";
import type { TrustedKeysCardProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/TrustedKeysCard/TrustedKeysCard.types";
import { t } from "@ValenceI18n/t";

/**
 * Lists the signing keys this server trusts beside Valence's own and lets an administrator add one,
 * or remove a saved one once they confirm, leaving keys the environment sets untouched.
 *
 * @param keys - Every key trusted now.
 * @param onSaved - Told the keys changed.
 */
const TrustedKeysCard = ({ keys, onSaved }: TrustedKeysCardProps) => {
  const [id, setId] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [forgetting, setForgetting] = useState<string | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const idProblem =
    isChecked && id.trim() === ""
      ? t("screens.pluginsPanel.trustedKeysCard.giveTheKeyItsId")
      : null;
  const keyProblem =
    isChecked && publicKey.trim() === ""
      ? t("screens.pluginsPanel.trustedKeysCard.pasteThePublicKey")
      : null;
  const [answered, setAnswered] = useState<{
    after: TrustedKeysCardProps["keys"];
    keys: TrustedKeysCardProps["keys"];
  } | null>(null);
  const shown = answered !== null && answered.after === keys ? answered.keys : keys;
  const saved = shown.filter((key) => !key.isFromVariable);

  const save = (next: TrustedKey[], said: string): Promise<boolean> => {
    setIsSaving(true);

    return saveTrustedKeys(next)
      .then((now) => {
        setAnswered({ after: keys, keys: now });
        worked(said);
        setId("");
        setPublicKey("");
        setIsChecked(false);
        onSaved();

        return true;
      })
      .catch((problem: Error) => {
        failed(problem.message);

        return false;
      })
      .finally(() => {
        setIsSaving(false);
        setForgetting(null);
      });
  };

  const closeAdding = () => {
    setIsAdding(false);
    setIsChecked(false);
  };

  return (
    <Section
      inset
      title={t("screens.pluginsPanel.trustedKeysCard.trustedSigningKeys")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          shape="pill"
          icon={PlusFilledIcon}
          onClick={() => {
            setIsAdding(true);
          }}
        >
          {t("screens.adminArea.serviceKeyRow.addKey")}
        </Button>
      }
    >
      <div className="flex flex-col gap-3 p-2">
        <p className="text-sm text-muted">
          {t("screens.pluginsPanel.trustedKeysCard.pluginsSignedByOneOfThese")}
        </p>

        {shown.length === 0 ? (
          <p className="text-sm text-muted">
            {t("screens.pluginsPanel.trustedKeysCard.onlyValencesOwnKey")}
          </p>
        ) : (
          <List>
            {shown.map((key) => (
              <ListRow
                key={key.id}
                inline
                title={key.id}
                media={
                  <span className="flex size-8 items-center justify-center rounded-[calc(12px*var(--round))] bg-wash text-muted">
                    <Icon of={KeyFilledIcon} size={15} tone="inherit" />
                  </span>
                }
                description={<span className="block truncate font-mono">{key.publicKey}</span>}
              >
                {key.isFromVariable ? (
                  <Badge size="sm" tone="quiet" soft icon={null}>
                    {t("screens.pluginsPanel.trustedKeysCard.setByTheEnvironment")}
                  </Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    shape="pill"
                    disabled={isSaving}
                    onClick={() => {
                      setForgetting(key.id);
                    }}
                  >
                    {t("common.forget")}
                  </Button>
                )}
              </ListRow>
            ))}
          </List>
        )}
      </div>

      <Dialog
        label={t("screens.pluginsPanel.trustedKeysCard.trustASigningKey")}
        open={isAdding}
        onOpenChange={(open) => {
          if (!open) {
            closeAdding();
          }
        }}
      >
        <DialogHeader closeLabel={t("common.close")}>
          <DialogTitle>{t("screens.pluginsPanel.trustedKeysCard.trustASigningKey")}</DialogTitle>
        </DialogHeader>
        <Form
          aria-label={t("screens.pluginsPanel.trustedKeysCard.trustASigningKey")}
          noValidate
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            setIsChecked(true);

            if (id.trim() === "" || publicKey.trim() === "") {
              return;
            }

            void save(
              [
                ...saved.map((key) => ({ id: key.id, publicKey: key.publicKey })),
                { id: id.trim(), publicKey: publicKey.trim() },
              ],
              t("screens.pluginsPanel.trustedKeysCard.nowTrustingId", { id: id.trim() }),
            ).then((isSaved) => {
              if (isSaved) {
                closeAdding();
              }
            });
          }}
        >
          <DialogContent>
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                {t("screens.pluginsPanel.trustedKeysCard.pluginsSignedByOneOfThese")}
              </p>
              <Field
                label={t("screens.pluginsPanel.trustedKeysCard.keyId")}
                {...(idProblem === null ? {} : { error: idProblem })}
              >
                <Input value={id} onValueChange={setId} autoComplete="off" />
              </Field>
              <Field
                label={t("screens.pluginsPanel.trustedKeysCard.publicKey")}
                {...(keyProblem === null ? {} : { error: keyProblem })}
              >
                <Input code value={publicKey} onValueChange={setPublicKey} autoComplete="off" />
              </Field>
            </div>
          </DialogContent>
          <DialogFooter
            dismiss={{ label: t("common.cancel"), onChoose: closeAdding }}
            confirm={{
              label: t("screens.pluginsPanel.trustedKeysCard.trustKey"),
              submit: true,
              loading: isSaving,
            }}
          />
        </Form>
      </Dialog>

      <AlertDialog
        title={t("screens.pluginsPanel.trustedKeysCard.stopTrustingId", { id: forgetting ?? "" })}
        detail={t("screens.pluginsPanel.trustedKeysCard.pluginsItSignedStayInstalled")}
        confirmLabel={t("common.forget")}
        dismissLabel={t("common.cancel")}
        destructive
        busy={isSaving}
        open={forgetting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setForgetting(null);
          }
        }}
        onConfirm={() => {
          if (forgetting !== null) {
            void save(
              saved
                .filter((each) => each.id !== forgetting)
                .map((each) => ({ id: each.id, publicKey: each.publicKey })),
              t("screens.pluginsPanel.trustedKeysCard.noLongerTrustingId", { id: forgetting }),
            );
          }
        }}
      />
    </Section>
  );
};

TrustedKeysCard.displayName = "TrustedKeysCard";

export { TrustedKeysCard };
