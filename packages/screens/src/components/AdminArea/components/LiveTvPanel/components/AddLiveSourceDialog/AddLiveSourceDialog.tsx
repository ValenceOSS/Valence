import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  AppWindow as AppWindowIcon,
  Earth as EarthIcon,
  FileArrowUp as FileArrowUpIcon,
  Image as ImageIcon,
  List as ListIcon,
  Play as PlayIcon,
  Server as ServerIcon,
  Signal as SignalIcon,
} from "@keyline-icons/react";
import { AnimatedHeight } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { stepSlide } from "@ValenceLabs/core/animations/stepSlide";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { FileInput } from "@ValenceLabs/core/components/FileInput/FileInput";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";

import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { accountInXtreamLink } from "@ValenceClient/live/accountInXtreamLink";
import { addLiveSource } from "@ValenceClient/live/addLiveSource";
import { changeLiveSourcePicture } from "@ValenceClient/live/changeLiveSourcePicture";
import { describeXtreamAccount } from "@ValenceClient/live/describeXtreamAccount";
import { readXtreamCategories } from "@ValenceClient/live/readXtreamCategories";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { NewLiveSourceSchema, XtreamLoginSchema } from "@ValenceContracts/schemas/LiveTv";
import { GuideSuggestions } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/GuideSuggestions/GuideSuggestions";
import { XtreamUserAgentField } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XtreamUserAgentField";
import { XtreamCategoryPicker } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoryPicker/XtreamCategoryPicker";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { t } from "@ValenceI18n/t";
import { ChoiceRow } from "@ValenceScreens/components/ChoiceRow/ChoiceRow";
import type { XtreamCategories } from "@ValenceContracts/schemas/LiveTv";
import type { AddLiveSourceDialogProps } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/AddLiveSourceDialog/AddLiveSourceDialog.types";

type Way = "stream" | "embed" | "playlistUrl" | "playlistFile" | "xtream" | "tuner" | "iptvOrg";

const WAYS: readonly { id: Way; label: string; about: string; icon: typeof ListIcon }[] = [
  {
    id: "xtream",
    label: t("screens.adminArea.liveTvPanel.xtream"),
    about: t("screens.adminArea.liveTvPanel.anIptvProvidersServerWithTheAccountItGaveYou"),
    icon: ServerIcon,
  },
  {
    id: "playlistUrl",
    label: t("screens.adminArea.liveTvPanel.m3uPlaylist"),
    about: t("screens.adminArea.liveTvPanel.aLinkToOneOrAPlaylistFileToUpload"),
    icon: ListIcon,
  },
  {
    id: "iptvOrg",
    label: t("screens.adminArea.liveTvPanel.iptvOrg"),
    about: t("screens.adminArea.liveTvPanel.freePubliclyAvailableChannelsByCountryOrCategory"),
    icon: EarthIcon,
  },
  {
    id: "tuner",
    label: t("screens.adminArea.liveTvPanel.tuner"),
    about: t("screens.adminArea.liveTvPanel.anHdhomerunOnYourNetworkOrAnythingThatWorksLikeOne"),
    icon: SignalIcon,
  },
  {
    id: "stream",
    label: t("screens.adminArea.liveTvPanel.oneStream"),
    about: t("screens.adminArea.liveTvPanel.aSingleChannelFromItsStreamAddress"),
    icon: PlayIcon,
  },
  {
    id: "embed",
    label: t("screens.adminArea.liveTvPanel.embeddedPage"),
    about: t("screens.adminArea.liveTvPanel.aWebPageWithItsOwnPlayerShownInAFrame"),
    icon: AppWindowIcon,
  },
];

/**
 * The name a provider's source is given where none is typed: its server's host.
 *
 * @param address - The server's address as typed.
 * @returns The host, or the address as typed where it is no address.
 */
const hostOf = (address: string): string => {
  try {
    return new URL(address.trim()).hostname;
  } catch {
    return address.trim();
  }
};

/**
 * Adds a live TV source. It opens on what can be added, a row each with what it is for, the most
 * asked for first, a playlist one row whether it is linked to or uploaded, and the one chosen opens its form, which says what it is adding; Back goes back a
 * step, to the provider's sign-in from its categories or else to choose again, and the close button
 * at its head is how it is left. Each step slides in from the side it was reached from as the one
 * before slides out the other way, the dialog easing to its height and its buttons easing in and
 * out with the step that has them. One of seven ways: a single stream by its address, such as a sports
 * channel's; a web page whose own player is shown in a frame; a playlist of channels by address, or
 * uploaded as a file; an Xtream provider's account; an HDHomeRun tuner on the network; or a
 * country's or category's playlist from iptv-org, picked from a list. A guide's address can go with
 * any but an Xtream account, which brings the provider's own, and a single stream or page can be
 * given a picture for its logo. The source's channels are read as it is added, and anything wrong
 * is said before the dialog closes.
 *
 * An Xtream account is added in two steps. The provider is signed in to first and its categories
 * listed, and only the categories ticked are brought in, since a provider's tens of thousands of
 * channels would swamp the guide. Changing the server or the account goes back to the first step.
 * The user agent it asks as is chosen with the account, so a provider that only lets certain apps in
 * can be signed in to from the start.
 *
 * @param isOpen - Whether the dialog is raised.
 * @param onClose - Told to lower it.
 * @param onAdded - Told once a source is added.
 */
const AddLiveSourceDialog = ({ isOpen, onClose, onAdded }: AddLiveSourceDialogProps) => {
  const [way, setWay] = useState<Way>("stream");
  const [isChoosing, setIsChoosing] = useState(true);
  const [direction, setDirection] = useState(1);
  const prefersReducedMotion = useReducedMotionConfig();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [guideUrl, setGuideUrl] = useState("");
  const [playlist, setPlaylist] = useState<{ name: string; text: string } | null>(null);
  const [picture, setPicture] = useState<File | null>(null);
  const [iptvBy, setIptvBy] = useState<"country" | "category">("country");
  const [iptvPick, setIptvPick] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [userAgent, setUserAgent] = useState<string | null>(null);
  const [xtream, setXtream] = useState<XtreamCategories | null>(null);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const stepKey = isChoosing
    ? "whatToAdd"
    : way === "xtream" && xtream !== null
      ? "categories"
      : way === "playlistFile"
        ? "playlistUrl"
        : way;
  const catalogue = useQuery({ ...liveQueries.iptvOrg(), enabled: isOpen && way === "iptvOrg" });

  const iptvOptions =
    iptvBy === "country"
      ? (catalogue.data?.countries ?? []).map((country) => ({
          id: country.playlistUrl,
          label: `${country.flag} ${country.name}`.trim(),
        }))
      : (catalogue.data?.categories ?? []).map((category) => ({
          id: category.playlistUrl,
          label: category.name,
        }));
  const picked = iptvOptions.find((option) => option.id === iptvPick) ?? null;

  const close = () => {
    setName("");
    setAddress("");
    setLogoUrl("");
    setGuideUrl("");
    setPlaylist(null);
    setPicture(null);
    setIptvPick("");
    setUsername("");
    setPassword("");
    setUserAgent(null);
    setXtream(null);
    setChosen(new Set());
    setProblem(null);
    setIsChoosing(true);
    setDirection(1);
    onClose();
  };

  const signInAgain = () => {
    setXtream(null);
    setChosen(new Set());
  };

  const back = () => {
    setProblem(null);
    setDirection(-1);

    if (way === "xtream" && xtream !== null) {
      signInAgain();

      return;
    }

    setIsChoosing(true);
  };

  const readCategories = () => {
    const linked = accountInXtreamLink(address);
    const signingInAs =
      username.trim() === "" && password === "" && linked !== null
        ? linked
        : { username: username.trim(), password };

    setUsername(signingInAs.username);
    setPassword(signingInAs.password);

    const login = XtreamLoginSchema.safeParse({
      address: address.trim(),
      ...signingInAs,
      ...(userAgent === null ? {} : { userAgent }),
    });

    if (!login.success) {
      setProblem(t("screens.adminArea.liveTvPanel.fillInTheServerAndAccount"));

      return;
    }

    setIsSaving(true);
    setProblem(null);

    void readXtreamCategories(login.data)
      .then((sent) => {
        if (sent.refusal !== null || sent.value === null) {
          setProblem(failureOfRefusal(sent.refusal) ?? t("common.thatCouldNotBeRead"));

          return;
        }

        setDirection(1);
        setXtream(sent.value);
        setChosen(new Set());
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  const asked = () => {
    const guide = guideUrl.trim() === "" ? null : guideUrl;
    const named = name.trim();

    switch (way) {
      case "stream":
      case "embed":
        return {
          kind: way,
          name: named,
          address: address.trim(),
          logoUrl: logoUrl.trim() === "" ? null : logoUrl.trim(),
          guideUrl: guide,
        };
      case "playlistUrl":
      case "tuner":
        return { kind: way, name: named, address: address.trim(), guideUrl: guide };
      case "playlistFile":
        return {
          kind: "playlistFile",
          name: named === "" ? (playlist?.name ?? "") : named,
          playlist: playlist?.text ?? "",
          guideUrl: guide,
        };
      case "xtream":
        return {
          kind: "xtream",
          name: named === "" ? hostOf(address) : named,
          address: address.trim(),
          username: username.trim(),
          password,
          ...(userAgent === null ? {} : { userAgent }),
          categoryIds: xtream === null || xtream.categories.length === 0 ? null : [...chosen],
        };
      case "iptvOrg":
        return {
          kind: "playlistUrl",
          name:
            named === ""
              ? t("screens.adminArea.liveTvPanel.iptvOrgName", { name: picked?.label ?? "" })
              : named,
          address: iptvPick,
          guideUrl: guide,
        };
    }
  };

  const save = () => {
    if (way === "xtream" && xtream === null) {
      readCategories();

      return;
    }

    if (way === "xtream" && xtream !== null && xtream.categories.length > 0 && chosen.size === 0) {
      setProblem(t("screens.adminArea.liveTvPanel.chooseAtLeastOneCategory"));

      return;
    }

    const parsed = NewLiveSourceSchema.safeParse(asked());

    if (!parsed.success) {
      setProblem(
        way === "xtream"
          ? t("screens.adminArea.liveTvPanel.fillInTheServerAndAccount")
          : t("screens.adminArea.liveTvPanel.fillInANameAndAnAddress"),
      );

      return;
    }

    setIsSaving(true);
    setProblem(null);

    void addLiveSource(parsed.data)
      .then(async (sent) => {
        const pictured =
          sent.value === null || picture === null || (way !== "stream" && way !== "embed")
            ? null
            : await changeLiveSourcePicture(sent.value.id, picture);

        if (pictured !== null && pictured.refusal !== null) {
          failed(pictured.refusal);
        }

        const isAdded = tellOutcome(
          t("screens.adminArea.liveTvPanel.addedNameWithCountChannels", {
            name: sent.value?.name ?? parsed.data.name,
            count: String(sent.value?.channelCount ?? 0),
          }),
          failureOfRefusal(sent.refusal),
        );

        if (isAdded) {
          onAdded();
          close();
        }
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Dialog
      label={t("screens.adminArea.liveTvPanel.addALiveTvSource")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.liveTvPanel.addALiveTvSource")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("screens.adminArea.liveTvPanel.addALiveTvSource")}
        onSubmit={(event) => {
          event.preventDefault();

          if (!isChoosing) {
            save();
          }
        }}
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <AnimatedHeight>
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={stepKey}
                custom={direction}
                variants={stepSlide(prefersReducedMotion)}
                initial="enter"
                animate="center"
                exit="exit"
                transition={revealTransition(prefersReducedMotion)}
              >
                {isChoosing ? (
                  <div
                    role="group"
                    aria-label={t("screens.adminArea.liveTvPanel.whatToAdd")}
                    className="flex flex-col gap-1"
                  >
                    {WAYS.map((one) => (
                      <ChoiceRow
                        key={one.id}
                        label={one.label}
                        about={one.about}
                        lead={
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-wash text-text">
                            <Icon of={one.icon} size={18} />
                          </span>
                        }
                        onChoose={() => {
                          setWay(one.id);
                          setDirection(1);
                          setIsChoosing(false);
                          setProblem(null);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-3 rounded-xl bg-wash px-3 py-2.5">
                      <Icon
                        of={
                          WAYS.find(
                            (one) => one.id === (way === "playlistFile" ? "playlistUrl" : way),
                          )?.icon ?? PlayIcon
                        }
                        size={18}
                      />
                      <span className="flex-1 text-sm font-medium text-text">
                        {
                          WAYS.find(
                            (one) => one.id === (way === "playlistFile" ? "playlistUrl" : way),
                          )?.label
                        }
                      </span>
                    </div>

                    {way === "playlistUrl" || way === "playlistFile" ? (
                      <ToggleGroup
                        label={t("screens.adminArea.liveTvPanel.whereThePlaylistIs")}
                        size="sm"
                        className="self-start"
                        value={way}
                        onValueChange={(next) => {
                          if (next !== "") {
                            setWay(next === "playlistFile" ? "playlistFile" : "playlistUrl");
                            setProblem(null);
                          }
                        }}
                      >
                        <Toggle value="playlistUrl">
                          {t("screens.adminArea.liveTvPanel.fromALink")}
                        </Toggle>
                        <Toggle value="playlistFile">
                          {t("screens.adminArea.liveTvPanel.fromAFile")}
                        </Toggle>
                      </ToggleGroup>
                    ) : null}

                    {way === "xtream" && xtream !== null ? null : (
                      <Field
                        label={t("common.name")}
                        description={
                          way === "playlistFile" || way === "iptvOrg" || way === "xtream"
                            ? t("screens.adminArea.liveTvPanel.leftEmptyItIsNamedForYou")
                            : undefined
                        }
                      >
                        <Input value={name} onValueChange={setName} />
                      </Field>
                    )}

                    {way === "xtream" && xtream === null ? (
                      <>
                        <Field
                          label={t("common.serverAddress")}
                          description={t(
                            "screens.adminArea.liveTvPanel.theAddressYourProviderGaveYou",
                          )}
                        >
                          <Input value={address} onValueChange={setAddress} type="url" />
                        </Field>
                        <Field label={t("common.username")}>
                          <Input value={username} onValueChange={setUsername} autoComplete="off" />
                        </Field>
                        <Field label={t("common.password")}>
                          <Input
                            value={password}
                            onValueChange={setPassword}
                            type="password"
                            autoComplete="new-password"
                          />
                        </Field>
                        <XtreamUserAgentField initial={userAgent} onChange={setUserAgent} />
                      </>
                    ) : null}

                    {way === "xtream" && xtream !== null ? (
                      <div className="flex flex-col gap-6">
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate text-sm font-medium text-text">
                            {t("screens.adminArea.liveTvPanel.signedInAsUsername", {
                              username: username.trim(),
                            })}
                          </span>
                          <span className="text-xs text-muted">
                            {describeXtreamAccount(xtream.account)}
                          </span>
                        </span>
                        <XtreamCategoryPicker
                          categories={xtream.categories}
                          chosen={chosen}
                          onChange={(next) => {
                            setChosen(next);
                            setProblem(null);
                          }}
                          isDisabled={isSaving}
                        />
                      </div>
                    ) : null}

                    {way === "stream" ||
                    way === "embed" ||
                    way === "playlistUrl" ||
                    way === "tuner" ? (
                      <Field
                        label={
                          way === "stream"
                            ? t("screens.adminArea.liveTvPanel.streamAddress")
                            : way === "embed"
                              ? t("screens.adminArea.liveTvPanel.pageAddress")
                              : way === "tuner"
                                ? t("screens.adminArea.liveTvPanel.tunerAddress")
                                : t("screens.adminArea.liveTvPanel.playlistAddress")
                        }
                        description={
                          way === "stream"
                            ? t("screens.adminArea.liveTvPanel.anHlsAddressOrAnyStream")
                            : way === "embed"
                              ? t("screens.adminArea.liveTvPanel.aPageWithItsOwnPlayer")
                              : way === "tuner"
                                ? t("screens.adminArea.liveTvPanel.theHdHomeRunsAddress")
                                : t("screens.adminArea.liveTvPanel.anM3uPlaylistEachStream")
                        }
                      >
                        <Input value={address} onValueChange={setAddress} type="url" />
                      </Field>
                    ) : null}

                    {way === "stream" || way === "embed" ? (
                      <Field label={t("screens.adminArea.liveTvPanel.logoAddressOptional")}>
                        <Input value={logoUrl} onValueChange={setLogoUrl} type="url" />
                      </Field>
                    ) : null}

                    {way === "stream" || way === "embed" ? (
                      <div className="flex items-center gap-3">
                        <FileInput
                          aria-label={t("screens.adminArea.liveTvPanel.uploadAChannelPicture")}
                          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                          variant="secondary"
                          size="sm"
                          icon={ImageIcon}
                          value={[]}
                          onFilesChange={(files) => {
                            setPicture(files[0] ?? null);
                          }}
                        >
                          {picture === null
                            ? t("screens.adminArea.liveTvPanel.uploadAChannelPicture")
                            : t("common.chooseAnother")}
                        </FileInput>
                        <span className="truncate text-xs text-muted">{picture?.name ?? ""}</span>
                      </div>
                    ) : null}

                    {way === "playlistFile" ? (
                      <div className="flex items-center gap-3">
                        <FileInput
                          aria-label={t("screens.adminArea.liveTvPanel.chooseAPlaylist")}
                          accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl"
                          variant="secondary"
                          size="sm"
                          icon={FileArrowUpIcon}
                          value={[]}
                          onFilesChange={(files) => {
                            const file = files[0];

                            if (file !== undefined) {
                              void file.text().then((text) => {
                                setPlaylist({ name: file.name.replace(/\.m3u8?$/iu, ""), text });
                              });
                            }
                          }}
                        >
                          {t("screens.adminArea.liveTvPanel.chooseAPlaylist")}
                        </FileInput>
                        <span className="truncate text-xs text-muted">{playlist?.name ?? ""}</span>
                      </div>
                    ) : null}

                    {way === "iptvOrg" ? (
                      catalogue.isPending ? (
                        <Spinner size="sm" label={t("common.reading")} />
                      ) : catalogue.isError ? (
                        <p className="text-sm text-error">
                          {t("error.live.iptvOrgCouldNotBeReached")}
                        </p>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <ToggleGroup
                            label={t("screens.adminArea.liveTvPanel.pickBy")}
                            size="sm"
                            className="self-start"
                            value={iptvBy}
                            onValueChange={(next) => {
                              if (next !== "") {
                                setIptvBy(next === "category" ? "category" : "country");
                                setIptvPick("");
                              }
                            }}
                          >
                            <Toggle value="country">
                              {t("screens.adminArea.liveTvPanel.byCountry")}
                            </Toggle>
                            <Toggle value="category">
                              {t("screens.adminArea.liveTvPanel.byCategory")}
                            </Toggle>
                          </ToggleGroup>
                          <Field
                            label={
                              iptvBy === "country"
                                ? t("screens.adminArea.settingsPanel.country")
                                : t("screens.adminArea.indexerCatalogueDialog.category")
                            }
                          >
                            <Select
                              value={iptvPick === "" ? null : iptvPick}
                              placeholder={t("screens.adminArea.librarySettingsDialog.chooseOne")}
                              onValueChange={(next) => {
                                setIptvPick(next ?? "");
                              }}
                            >
                              {iptvOptions.map((option) => (
                                <SelectItem key={option.id} value={option.id}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </Select>
                          </Field>
                          <p className="text-xs text-muted">
                            {t("screens.adminArea.liveTvPanel.iptvOrgListsFreeChannels")}
                          </p>
                        </div>
                      )
                    ) : null}

                    {way === "xtream" ? null : (
                      <>
                        <Field
                          label={t("screens.adminArea.liveTvPanel.guideAddressOptional")}
                          description={t("screens.adminArea.liveTvPanel.anXmltvGuideSaysWhatsOn")}
                        >
                          <Input value={guideUrl} onValueChange={setGuideUrl} />
                        </Field>
                        <GuideSuggestions
                          chosen={guideUrl}
                          onAdd={(address) => {
                            setGuideUrl((was) => `${was.trim()} ${address}`.trim());
                          }}
                        />
                      </>
                    )}

                    {problem === null ? null : (
                      <p role="alert" className="text-sm text-error">
                        {problem}
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </AnimatedHeight>
        </DialogContent>

        <AnimatePresence initial={false}>
          {isChoosing ? null : (
            <motion.div
              key="footer"
              className="shrink-0 overflow-hidden"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={revealTransition(prefersReducedMotion)}
            >
              <DialogFooter
                dismiss={{ label: t("common.back"), onChoose: back }}
                confirm={{
                  label:
                    way === "xtream" && xtream === null
                      ? t("screens.adminArea.liveTvPanel.chooseCategories")
                      : t("common.add"),
                  submit: true,
                  loading: isSaving,
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Form>
    </Dialog>
  );
};

AddLiveSourceDialog.displayName = "AddLiveSourceDialog";

export { AddLiveSourceDialog };
