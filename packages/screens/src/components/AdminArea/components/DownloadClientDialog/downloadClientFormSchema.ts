import { z } from "zod";
import { isWebAddress } from "@ValenceCore/functions/isWebAddress";
import { readWholeNumber } from "@ValenceCore/functions/readWholeNumber";
import {
  DOWNLOAD_CATEGORY_KINDS,
  DownloadClientKindSchema,
  DownloadClientPluginSchema,
} from "@ValenceContracts/schemas/DownloadClient";
import { ClientGiveUpRulesSchema } from "@ValenceContracts/schemas/GiveUpRules";
import { giveUpRulesOf } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/giveUpRulesOf";
import type { DownloadClientDraft } from "@ValenceContracts/schemas/DownloadClient";
import { t } from "@ValenceI18n/t";

const CategoryFieldSchema = z.string().trim();

const downloadClientFormSchema = z
  .object({
    kind: DownloadClientKindSchema,
    plugin: DownloadClientPluginSchema.nullable(),
    name: z
      .string()
      .trim()
      .min(1, {
        error: t("screens.downloadClientDialog.readDownloadClientForm.giveTheClientAName"),
      }),
    url: z.string().trim(),
    username: z.string().trim(),
    password: z.string(),
    apiKey: z.string().trim(),
    categories: z
      .object({
        movies: CategoryFieldSchema,
        shows: CategoryFieldSchema,
        music: CategoryFieldSchema,
        books: CategoryFieldSchema,
      })
      .refine(
        (categories) =>
          DOWNLOAD_CATEGORY_KINDS.every((kind) => /^[\w .-]+$/.test(categories[kind])),
        {
          error: t(
            "screens.downloadClientDialog.readDownloadClientForm.aCategoryIsLettersNumbersSpaces",
          ),
        },
      )
      .refine(
        (categories) =>
          new Set(DOWNLOAD_CATEGORY_KINDS.map((kind) => categories[kind].toLowerCase())).size ===
          DOWNLOAD_CATEGORY_KINDS.length,
        {
          error: t("contracts.schemas.downloadClient.eachKindNeedsACategoryOf"),
        },
      ),
    remotePath: z.string().trim(),
    localPath: z.string().trim(),
    priority: z.string().refine((priority) => readWholeNumber(priority, 1, 50) !== null, {
      error: t("common.priorityIsAWholeNumberFrom"),
    }),
    isEnabled: z.boolean(),
    giveUpRules: ClientGiveUpRulesSchema,
  })
  .refine((form) => form.kind === "plugin" || form.kind === "direct" || isWebAddress(form.url), {
    error: t("common.theAddressNeedsToBeA"),
    path: ["url"],
  })
  .refine((form) => form.kind !== "plugin" || form.plugin !== null, {
    error: t("contracts.schemas.downloadClient.chooseWhichPluginSendsTheDownloads"),
    path: ["plugin"],
  })
  .refine((form) => (form.kind !== "plugin" && form.kind !== "direct") || form.localPath !== "", {
    error: t("contracts.schemas.downloadClient.enterTheFolderThisClientSaves"),
    path: ["localPath"],
  })
  .refine(
    (form) =>
      form.kind === "plugin" ||
      form.kind === "direct" ||
      (form.remotePath === "") === (form.localPath === ""),
    {
      error: t("screens.downloadClientDialog.readDownloadClientForm.sayWhereTheDownloadsFolderIs"),
      path: ["localPath"],
    },
  )
  .transform((form): DownloadClientDraft => {
    const isSabnzbd = form.kind === "sabnzbd";
    const isPlugin = form.kind === "plugin";
    const keepsFilesHere = isPlugin || form.kind === "direct";

    return {
      kind: form.kind,
      plugin: isPlugin ? form.plugin : null,
      name: form.name,
      url: keepsFilesHere ? "" : form.url,
      username: isSabnzbd || keepsFilesHere ? "" : form.username,
      password: isSabnzbd || keepsFilesHere ? "" : form.password,
      apiKey: isSabnzbd ? form.apiKey : "",
      categories: form.categories,
      remotePath: keepsFilesHere ? "" : form.remotePath,
      localPath: form.localPath,
      priority: readWholeNumber(form.priority, 1, 50) ?? 1,
      isEnabled: form.isEnabled,
      giveUpRules: ClientGiveUpRulesSchema.parse(
        Object.fromEntries(
          giveUpRulesOf(form.kind, form.plugin).flatMap((rule) =>
            form.giveUpRules[rule] === undefined ? [] : [[rule, form.giveUpRules[rule]]],
          ),
        ),
      ),
    };
  });

export { downloadClientFormSchema };
