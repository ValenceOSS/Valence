import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import { ChapterTitlesDialog } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterTitlesDialog";
import { t } from "@ValenceI18n/t";
import type { TitleChaptersProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleChapters/TitleChapters.types";

/**
 * How many chapters a film or episode is played with, and the way to their titles.
 *
 * @param mediaId - The file.
 * @param name - What the film or episode is called.
 */
const TitleChapters = ({ mediaId, name }: TitleChaptersProps) => {
  const isThere = useServerHas("chapters.titles") === true;
  const chapters = useQuery({ ...playbackQueries.chapters(mediaId), enabled: isThere });
  const [isEditing, setIsEditing] = useState(false);

  if (!isThere) {
    return null;
  }

  return (
    <Card title={t("common.chapters")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-body text-sm text-muted">
          {chapters.data === undefined
            ? null
            : chapters.data.length === 0
              ? t("screens.adminArea.chapterTitles.noChapters")
              : t("common.count.chapters", { count: chapters.data.length })}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setIsEditing(true);
          }}
        >
          {t("screens.adminArea.chapterTitles.editTitles")}
        </Button>
      </div>
      <ChapterTitlesDialog
        of={isEditing ? { kind: "media", id: mediaId } : null}
        name={name}
        onClose={() => {
          setIsEditing(false);
        }}
      />
    </Card>
  );
};

TitleChapters.displayName = "TitleChapters";

export { TitleChapters };
