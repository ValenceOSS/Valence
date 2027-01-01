import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search as SearchIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { CommandPalette } from "@ValenceLabs/core/components/CommandPalette/CommandPalette";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { groupResults } from "@ValenceDocs/components/DocsSearch/groupResults";
import { searchDocs } from "@ValenceDocs/content/searchDocs";
import { toSearchText } from "@ValenceDocs/content/toSearchText";
import type { DocPage } from "@ValenceDocs/content/DocPage.types";
import type { SearchEntry } from "@ValenceDocs/content/searchDocs";

type DocsSearchProps = {
  pages: readonly DocPage[];
  sources: Readonly<Record<string, () => Promise<string>>>;
};

/**
 * The search button in the top bar, and the palette it opens over the page.
 *
 * Opens from the button, from Ctrl or Command with K, and from the slash key where nothing is being
 * typed into. With nothing typed it lists every page as the sidebar does; typing searches the text of
 * every page, which is read the first time the palette opens, because most visitors never search and
 * the text of every page is the largest thing on the site. What was typed is cleared on opening rather
 * than on closing, so the results hold still while the palette fades away.
 *
 * @param pages - Every page.
 * @param sources - How to read each page's source, keyed by its file path.
 */
const DocsSearch = ({ pages, sources }: DocsSearchProps) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<readonly SearchEntry[] | null>(null);

  const open = useCallback(() => {
    setQuery("");
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isTyping =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();

        if (isOpen) {
          close();
        } else {
          open();
        }
      } else if (event.key === "/" && !isTyping) {
        event.preventDefault();
        open();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [close, isOpen, open]);

  useEffect(() => {
    if (!isOpen || entries !== null) {
      return;
    }

    setEntries([]);

    void Promise.all(
      pages.map(async (page): Promise<SearchEntry> => {
        const read = sources[`.${page.path}.mdx`];

        return {
          path: page.path,
          title: page.title,
          sectionTitle: page.sectionTitle,
          text: read === undefined ? page.description : toSearchText(await read()),
        };
      }),
    )
      .then(setEntries)
      .catch(() => {
        setEntries(
          pages.map((page) => ({
            path: page.path,
            title: page.title,
            sectionTitle: page.sectionTitle,
            text: page.description,
          })),
        );
      });
  }, [entries, isOpen, pages, sources]);

  const groups = groupResults(
    query.trim() === ""
      ? pages.map((page) => ({
          path: page.path,
          title: page.title,
          sectionTitle: page.sectionTitle,
          detail: page.description,
        }))
      : searchDocs(entries ?? [], query).map((result) => ({
          path: result.path,
          title: result.title,
          sectionTitle: result.sectionTitle,
          detail: result.snippet,
        })),
  );

  return (
    <>
      <Button
        variant="subtle"
        aria-label="Search the docs"
        className="min-w-0 gap-2.5 text-[0.9375rem]"
        onClick={open}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon of={SearchIcon} size={16} />
          <span className="hidden truncate md:inline">Search the docs</span>
        </span>

        <span
          aria-hidden
          className="hidden rounded-md bg-wash px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted md:inline lg:hidden xl:inline"
        >
          Ctrl K
        </span>
      </Button>

      <CommandPalette
        label="Search the documentation"
        open={isOpen}
        instant={false}
        onOpenChange={(next) => {
          if (!next) {
            close();
          }
        }}
        query={query}
        onQueryChange={setQuery}
        groups={groups}
        placeholder="Search every page"
        emptyLabel={
          entries === null || entries.length === 0
            ? "Reading the pages..."
            : "Nothing matches that."
        }
        onSelect={(path) => {
          close();
          void navigate({ to: path });
        }}
      />
    </>
  );
};

DocsSearch.displayName = "DocsSearch";

export type { DocsSearchProps };

export { DocsSearch };
