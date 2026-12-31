import {
  Gif as GifIcon,
  Search as SearchIcon,
  TrendingUp as TrendingIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ChoiceTile } from "@ValenceLabs/core/components/ChoiceTile/ChoiceTile";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import type { GifPickerProps } from "@ValenceLabs/core/components/GifPicker/GifPicker.types";

const LOADING = ["a", "b", "c", "d", "e", "f"] as const;

/**
 * Looking for a GIF: a search field, and under it either the categories to start from, trending
 * first, each a tile with a moving preview behind its name, or the GIFs found in two columns, each
 * at its own height, with more read when asked. Typing searches, a category searches for its own
 * words, and emptying the field goes back to the categories.
 *
 * @param query - What is being looked at: null for the categories, empty for trending, or words.
 * @param onQueryChange - Told what to look at next.
 * @param categories - The categories to start from.
 * @param trendingPreview - A moving picture behind the trending tile.
 * @param gifs - The GIFs found, or null while showing the categories.
 * @param isLoading - Whether GIFs are on their way.
 * @param hasFailed - Whether they could not be read.
 * @param hasMore - Whether there are more to read.
 * @param onMore - Reads the next page.
 * @param onPick - Told the GIF chosen.
 * @param labels - The words it says, in English unless given.
 */
const GifPicker = ({
  query,
  onQueryChange,
  categories,
  trendingPreview,
  gifs,
  isLoading = false,
  hasFailed = false,
  hasMore = false,
  onMore,
  onPick,
  labels = {},
}: GifPickerProps) => {
  const isBrowsing = query === null;

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <Input
        type="search"
        icon={SearchIcon}
        value={query ?? ""}
        aria-label={labels.search ?? "Search GIFs"}
        placeholder={labels.search ?? "Search GIFs"}
        onValueChange={(next) => {
          onQueryChange(next.trim() === "" ? null : next);
        }}
      />

      {isBrowsing ? (
        <div className="grid grid-cols-2 gap-3">
          <ChoiceTile
            label={labels.trending ?? "Trending GIFs"}
            showsLabel
            icon={TrendingIcon}
            shape="wide"
            className="min-h-28"
            onClick={() => {
              onQueryChange("");
            }}
            backdrop={
              trendingPreview === undefined ? undefined : <img alt="" src={trendingPreview} />
            }
          />

          {categories.map((category) => (
            <ChoiceTile
              key={category.query}
              label={category.name}
              showsLabel
              shape="wide"
              className="min-h-28"
              onClick={() => {
                onQueryChange(category.query);
              }}
              backdrop={<img alt="" loading="lazy" src={category.preview} />}
            />
          ))}
        </div>
      ) : hasFailed ? (
        <EmptyState
          icon={GifIcon}
          tone="error"
          size="section"
          title={labels.unreachable ?? "GIFs aren’t available right now."}
        />
      ) : gifs !== null && gifs.length === 0 && !isLoading ? (
        <EmptyState icon={GifIcon} size="section" title={labels.nothingFound ?? "No GIFs found."} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="columns-2 gap-3 *:mb-3">
            {(gifs ?? []).map((gif) => (
              <Button
                key={gif.id}
                variant="plain"
                morph={false}
                aria-label={gif.title}
                onClick={() => {
                  onPick(gif);
                }}
                className="[corner-shape:round] relative block w-full break-inside-avoid overflow-hidden rounded-[calc(20px*var(--round))] bg-wash transition-transform duration-(--bounce-dur) ease-(--bounce-ease) focus-visible:[outline:var(--focus-ring)] active:scale-[0.97]"
                style={{ aspectRatio: `${String(gif.width)} / ${String(gif.height)}` }}
              >
                <img
                  alt=""
                  loading="lazy"
                  src={gif.moving}
                  className="absolute inset-0 size-full object-cover"
                />
              </Button>
            ))}

            {isLoading
              ? LOADING.map((key, at) => (
                  <Skeleton key={key} shape="card" width="100%" height={at % 2 === 0 ? 128 : 176} />
                ))
              : null}
          </div>

          {hasMore && !isLoading && onMore !== undefined ? (
            <Button variant="secondary" onClick={onMore} className="self-center">
              {labels.more ?? "Show more"}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
};

GifPicker.displayName = "GifPicker";

export { GifPicker };
