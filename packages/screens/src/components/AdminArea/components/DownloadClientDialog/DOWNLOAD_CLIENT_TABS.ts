const DOWNLOAD_CLIENT_TABS = ['connection', 'categories', 'downloads', 'rules'] as const;

type DownloadClientTab = (typeof DOWNLOAD_CLIENT_TABS)[number];

export type { DownloadClientTab };

export { DOWNLOAD_CLIENT_TABS };
