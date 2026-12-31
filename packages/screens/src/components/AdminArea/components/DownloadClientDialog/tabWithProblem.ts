import { downloadClientFormSchema } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/downloadClientFormSchema";
import type { DownloadClientForm } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/readDownloadClientForm";
import type { DownloadClientTab } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/DOWNLOAD_CLIENT_TABS";

/**
 * The tab holding the first thing wrong with the form, so trying a client that cannot be tried
 * shows what stops it. A client that keeps its files on this machine sets its folder with its
 * connection.
 *
 * @param form - The form as it stands.
 * @returns The tab, or null where nothing is wrong.
 */
const tabWithProblem = (form: DownloadClientForm): DownloadClientTab | null => {
  const parsed = downloadClientFormSchema.safeParse(form);

  if (parsed.success) {
    return null;
  }

  const field = parsed.error.issues[0]?.path[0];
  const keepsFilesHere = form.kind === "plugin" || form.kind === "direct";

  if (field === "categories") {
    return "categories";
  }

  if (field === "remotePath" || field === "priority") {
    return "downloads";
  }

  if (field === "localPath") {
    return keepsFilesHere ? "connection" : "downloads";
  }

  return "connection";
};

export { tabWithProblem };
