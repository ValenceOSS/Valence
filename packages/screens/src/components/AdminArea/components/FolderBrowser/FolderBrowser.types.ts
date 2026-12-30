type FolderBrowserProps = {
  start: string;
  onChoose: (path: string) => void;
  onCancel: () => void;
  onBrowse?: ((path: string) => void) | undefined;
  chooseLabel?: string | undefined;
};

export type { FolderBrowserProps };
