import { KeyRound as KeyIcon, Bin as BinIcon, Plus as PlusIcon } from "@keyline-icons/react";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { List } from "@ValenceLabs/core/components/List/List";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { CopyableAddress } from "@ValenceScreens/components/CopyableAddress/CopyableAddress";
import { SecretShownOnce } from "@ValenceScreens/components/SecretShownOnce/SecretShownOnce";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { makeAppPassword } from "@ValenceClient/plugins/makeAppPassword";
import { removeAppPassword } from "@ValenceClient/plugins/removeAppPassword";
import { describeKeyLastUsed } from "@ValenceClient/account/describeKeyLastUsed";
import type { AppPassword, MadeAppPassword } from "@ValenceContracts/schemas/Plugin";
import { t } from "@ValenceI18n/t";
import type { AppPasswordSectionProps } from "@ValenceScreens/components/AppPasswordsPanel/components/AppPasswordSection/AppPasswordSection.types";

const MOST_LABEL_CHARACTERS = 60;

/**
 * One plugin's app passwords for this profile: the address an app is given, the password just made
 * shown in full this once, a way to make another, and each one made with when it was last used and
 * a way to remove it once somebody has said so.
 *
 * @param pluginId - The plugin.
 * @param pluginName - Its name, as people know it.
 */
const AppPasswordSection = ({ pluginId, pluginName }: AppPasswordSectionProps) => {
  const queryClient = useQueryClient();
  const read = useQuery(pluginQueries.appPasswords(pluginId));
  const [label, setLabel] = useState("");
  const [isMaking, setIsMaking] = useState(false);
  const [made, setMade] = useState<MadeAppPassword | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [removing, setRemoving] = useState<AppPassword | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const readAgain = () =>
    queryClient.invalidateQueries({ queryKey: pluginQueries.appPasswords(pluginId).queryKey });

  const sayProblem = (error: Error | string) => {
    setProblem(error instanceof Error ? error.message : error);
  };

  if (read.isPending) {
    return (
      <Spinner
        center="area"
        label={t("screens.appPasswordsPanel.readingYourAppPasswords")}
        size="sm"
      />
    );
  }

  if (read.isError) {
    return (
      <ErrorState
        title={t("screens.appPasswordsPanel.yourAppPasswordsCouldNotBeRead")}
        onTryAgain={() => {
          void read.refetch();
        }}
      />
    );
  }

  return (
    <Section title={pluginName}>
      <div className="flex flex-col gap-4">
        <ListNote>{t("screens.appPasswordsPanel.appsSignInToPluginName", { pluginName })}</ListNote>

        <CopyableAddress
          title={t("screens.appPasswordsPanel.address")}
          detail={t("screens.appPasswordsPanel.giveThisAddressToTheApp", {
            routes: read.data.routes.map((route) => route.title).join(", "),
          })}
          address={read.data.address}
        />

        {made === null ? null : (
          <SecretShownOnce
            warning={t("screens.appPasswordsPanel.copyThePasswordNow")}
            details={[
              { id: "login", name: t("common.username"), value: made.password.login },
              { id: "secret", name: t("common.password"), value: made.secret },
            ]}
            copied={copied}
            onCopy={(id, value) => {
              void navigator.clipboard.writeText(value).then(() => {
                setCopied(id);
              });
            }}
          />
        )}

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();

            if (label.trim() === "" || isMaking) {
              return;
            }

            setIsMaking(true);
            setProblem(null);
            setCopied(null);

            void makeAppPassword(pluginId, label.trim())
              .then(async (password) => {
                setMade(password);
                setLabel("");
                await readAgain();
              })
              .catch(sayProblem)
              .finally(() => {
                setIsMaking(false);
              });
          }}
        >
          <Field label={t("screens.appPasswordsPanel.whatIsItFor")} hideLabel>
            <Input
              value={label}
              placeholder={t("screens.appPasswordsPanel.myPhone")}
              onValueChange={(value) => {
                setLabel(value.slice(0, MOST_LABEL_CHARACTERS));
              }}
              end={
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={PlusIcon}
                  morph={false}
                  loading={isMaking}
                  disabled={label.trim() === ""}
                >
                  {t("screens.appPasswordsPanel.makeAppPassword")}
                </Button>
              }
            />
          </Field>
        </form>

        {problem === null ? null : (
          <p role="alert" className="text-sm text-error">
            {problem}
          </p>
        )}

        {read.data.passwords.length === 0 ? (
          <EmptyState
            icon={KeyIcon}
            title={t("screens.appPasswordsPanel.noAppPasswordsYet")}
            size="compact"
          />
        ) : (
          <List>
            {read.data.passwords.map((password) => (
              <ListRow
                key={password.id}
                title={password.label}
                description={
                  <>
                    <code className="font-mono">{password.login}</code>
                    {" · "}
                    {describeKeyLastUsed(password.lastUsedAt)}
                  </>
                }
                inline
              >
                <Button
                  variant="ghost"
                  size="sm"
                  label={t("screens.appPasswordsPanel.removeLabel", { label: password.label })}
                  onClick={() => {
                    setRemoving(password);
                  }}
                  icon={BinIcon}
                />
              </ListRow>
            ))}
          </List>
        )}

        <AlertDialog
          title={t("screens.appPasswordsPanel.removeThisAppPassword")}
          detail={
            removing === null
              ? ""
              : t("screens.appPasswordsPanel.labelStopsWorking", {
                  label: removing.label,
                  pluginName,
                })
          }
          confirmLabel={t("common.removeIt")}
          destructive
          busy={isRemoving}
          open={removing !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRemoving(null);
            }
          }}
          onConfirm={() => {
            if (removing === null) {
              return;
            }

            const removed = removing;

            setIsRemoving(true);

            void removeAppPassword(pluginId, removed.id)
              .then(async () => {
                if (made?.password.id === removed.id) {
                  setMade(null);
                }

                await readAgain();
              })
              .catch(sayProblem)
              .finally(() => {
                setIsRemoving(false);
                setRemoving(null);
              });
          }}
        />
      </div>
    </Section>
  );
};

AppPasswordSection.displayName = "AppPasswordSection";

export { AppPasswordSection };
