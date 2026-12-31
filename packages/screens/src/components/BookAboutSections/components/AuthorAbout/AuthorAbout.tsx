import { User as UserIcon } from "@keyline-icons/react/duotone";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ReadMore } from "@ValenceLabs/core/components/ReadMore/ReadMore";
import { DialogSection } from "@ValenceScreens/components/DialogSection/DialogSection";
import type { AuthorAboutProps } from "@ValenceScreens/components/BookAboutSections/components/AuthorAbout/AuthorAbout.types";
import { t } from "@ValenceI18n/t";

/**
 * Who wrote a book, in its dialog: their portrait, their name, when they lived and how many books
 * they wrote, and their life as the catalogue tells it, cut short until somebody asks for the rest.
 *
 * @param author - Who wrote it, as the catalogue knows them.
 */
const AuthorAbout = ({ author }: AuthorAboutProps) => {
  const lived =
    author.born === null
      ? null
      : author.died === null
        ? t("screens.bookDialog.bornOn", { date: author.born })
        : t("screens.bookDialog.livedFromTo", { born: author.born, died: author.died });

  return (
    <DialogSection heading={t("screens.bookDialog.aboutTheAuthor")}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {author.photoUrl === null ? (
          <span className="flex aspect-[2/3] w-32 shrink-0 items-center justify-center rounded-xl bg-wash sm:w-40">
            <Icon of={UserIcon} size={40} tone="muted" />
          </span>
        ) : (
          <img
            src={author.photoUrl}
            alt=""
            className="aspect-[2/3] w-32 shrink-0 rounded-xl object-cover shadow-md sm:w-40"
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-lg font-semibold text-text">{author.name}</span>
            <span className="text-sm text-muted">
              {[
                lived,
                author.workCount === null
                  ? null
                  : t("common.count.books", { count: author.workCount }),
              ]
                .filter((part) => part !== null)
                .join(" · ")}
            </span>
          </div>

          {author.bio === null ? null : (
            <ReadMore
              lines={7}
              moreLabel={t("common.readMore")}
              lessLabel={t("common.readLess")}
              className="text-[0.95rem] leading-relaxed text-text"
            >
              {author.bio}
            </ReadMore>
          )}
        </div>
      </div>
    </DialogSection>
  );
};

AuthorAbout.displayName = "AuthorAbout";

export { AuthorAbout };
