type GifPickerCategory = {
  name: string;
  query: string;
  preview: string;
};

type GifPickerGif = {
  id: string;
  title: string;
  moving: string;
  width: number;
  height: number;
};

type GifPickerLabels = {
  search?: string | undefined;
  trending?: string | undefined;
  nothingFound?: string | undefined;
  more?: string | undefined;
  unreachable?: string | undefined;
};

type GifPickerProps = {
  query: string | null;
  onQueryChange: (query: string | null) => void;
  categories: readonly GifPickerCategory[];
  trendingPreview?: string | undefined;
  gifs: readonly GifPickerGif[] | null;
  isLoading?: boolean | undefined;
  hasFailed?: boolean | undefined;
  hasMore?: boolean | undefined;
  onMore?: (() => void) | undefined;
  onPick: (gif: GifPickerGif) => void;
  labels?: GifPickerLabels | undefined;
};

export type { GifPickerCategory, GifPickerGif, GifPickerLabels, GifPickerProps };
