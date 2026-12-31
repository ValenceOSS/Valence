import { Bin, Plus } from "@keyline-icons/react-native";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ACopyable } from "@ValenceMobile/components/ACopyable/ACopyable";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { ASecretToKeep } from "@ValenceMobile/components/ASecretToKeep/ASecretToKeep";
import { AStepCard } from "@ValenceMobile/components/AStepCard/AStepCard";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { TextField } from "@ValenceMobile/components/TextField/TextField";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { makeAppPassword } from "@ValenceClient/plugins/makeAppPassword";
import { removeAppPassword } from "@ValenceClient/plugins/removeAppPassword";
import { describeKeyLastUsed } from "@ValenceClient/account/describeKeyLastUsed";
import type { MadeAppPassword } from "@ValenceContracts/schemas/Plugin";
import { t } from "@ValenceI18n/t";
import type { AnAppPasswordPluginProps } from "@ValenceMobile/components/TheAccount/components/AnAppPasswordPlugin/AnAppPasswordPlugin.types";

const MOST_LABEL_CHARACTERS = 60;

const styles = StyleSheet.create({
  block: { gap: 6 },
  password: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 10 },
  said: { flex: 1, gap: 2 },
  whole: { gap: 20, padding: 16 },
});

/**
 * One plugin's app passwords for this profile, as the web's security page lists them: the address
 * an app is given, the password just made shown this once — each pressed to copy — a way to make
 * another, and each one made with its username, when it was last used and a way to remove it, which
 * asks first, since the app using it stops signing in at once.
 *
 * @param pluginId - The plugin.
 * @param pluginName - Its name, as people know it.
 */
const AnAppPasswordPlugin = ({ pluginId, pluginName }: AnAppPasswordPluginProps) => {
  const colours = useTheColours();
  const queryClient = useQueryClient();
  const read = useQuery(pluginQueries.appPasswords(pluginId));
  const [label, setLabel] = useState("");
  const [isMaking, setIsMaking] = useState(false);
  const [made, setMade] = useState<MadeAppPassword | null>(null);
  const [hasMade, setHasMade] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const readAgain = () =>
    queryClient.invalidateQueries({ queryKey: pluginQueries.appPasswords(pluginId).queryKey });

  const sayProblem = (error: Error | string) => {
    setProblem(error instanceof Error ? error.message : error);
  };

  const make = () => {
    if (label.trim() === "" || isMaking) {
      return;
    }

    setIsMaking(true);
    setProblem(null);

    void makeAppPassword(pluginId, label.trim())
      .then(async (password) => {
        setHasMade(true);
        setMade(password);
        setLabel("");
        await readAgain();
      })
      .catch(sayProblem)
      .finally(() => {
        setIsMaking(false);
      });
  };

  if (read.isPending) {
    return (
      <View style={styles.whole}>
        <ASpinner colour={colours.textMuted} />
      </View>
    );
  }

  if (read.isError) {
    return (
      <View style={styles.whole}>
        <Words tone="danger">{t("screens.appPasswordsPanel.yourAppPasswordsCouldNotBeRead")}</Words>
      </View>
    );
  }

  return (
    <>
      <AGroup>
        <View style={styles.whole}>
          <Words size="small" tone="muted">
            {t("screens.appPasswordsPanel.appsSignInToPluginName", { pluginName })}
          </Words>

          <View style={styles.block}>
            <Words isStrong>{t("screens.appPasswordsPanel.address")}</Words>
            <Words size="small" tone="muted">
              {t("screens.appPasswordsPanel.giveThisAddressToTheApp", {
                routes: read.data.routes.map((route) => route.title).join(", "),
              })}
            </Words>
            <ACopyable value={read.data.address} name={t("screens.appPasswordsPanel.address")} />
          </View>
        </View>
      </AGroup>

      {made === null ? null : (
        <AStepCard key="made" isArrived={false}>
          <ASecretToKeep
            says={t("screens.appPasswordsPanel.copyThePasswordNow")}
            secrets={[
              { name: t("common.username"), value: made.password.login },
              { name: t("common.password"), value: made.secret },
            ]}
            onDone={() => {
              setMade(null);
            }}
          />
        </AStepCard>
      )}

      {made === null ? (
        <AStepCard key="making" isArrived={!hasMade}>
          <AGroup>
            <View style={styles.whole}>
              <TextField
                label={t("screens.appPasswordsPanel.whatIsItFor")}
                placeholder={t("screens.appPasswordsPanel.myPhone")}
                value={label}
                onValueChange={(value) => {
                  setLabel(value.slice(0, MOST_LABEL_CHARACTERS));
                }}
                onSubmit={make}
              />

              {problem === null ? null : <Words tone="danger">{problem}</Words>}
            </View>

            <AnAccountRow
              icon={Plus}
              says={t("screens.appPasswordsPanel.makeAppPassword")}
              isBusy={isMaking}
              isDisabled={label.trim() === ""}
              onPress={make}
            />
          </AGroup>
        </AStepCard>
      ) : null}

      <AStepCard isArrived>
        <AGroup>
          <View style={styles.whole}>
            {read.data.passwords.length === 0 ? (
              <Words size="small" tone="muted">
                {t("screens.appPasswordsPanel.noAppPasswordsYet")}
              </Words>
            ) : (
              read.data.passwords.map((password) => (
                <View key={password.id} style={styles.password}>
                  <View style={styles.said}>
                    <Words isStrong>{password.label}</Words>
                    <Words size="small" tone="muted">
                      {[password.login, describeKeyLastUsed(password.lastUsedAt)].join(" · ")}
                    </Words>
                  </View>

                  <Button
                    tone="bare"
                    label={t("screens.appPasswordsPanel.removeLabel", { label: password.label })}
                    onPress={() => {
                      Alert.alert(
                        t("screens.appPasswordsPanel.removeThisAppPassword"),
                        t("screens.appPasswordsPanel.labelStopsWorking", {
                          label: password.label,
                          pluginName,
                        }),
                        [
                          { text: t("common.cancel"), style: "cancel" },
                          {
                            text: t("common.removeIt"),
                            style: "destructive",
                            onPress: () => {
                              void removeAppPassword(pluginId, password.id)
                                .then(async () => {
                                  if (made?.password.id === password.id) {
                                    setMade(null);
                                  }

                                  await readAgain();
                                })
                                .catch(sayProblem);
                            },
                          },
                        ],
                      );
                    }}
                  >
                    <Icon of={Bin} size={20} colour={colours.danger} />
                  </Button>
                </View>
              ))
            )}
          </View>
        </AGroup>
      </AStepCard>
    </>
  );
};

AnAppPasswordPlugin.displayName = "AnAppPasswordPlugin";

export { AnAppPasswordPlugin };
