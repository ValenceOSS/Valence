import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { playbackQueries } from '@ValenceClient/query/playbackQueries';
import { ChapterTitlesDialog } from '@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterTitlesDialog';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { TitleChaptersProps } from './TitleChapters.types';

/**
 * How many chapters a film or episode is played with, and the way to their titles.
 *
 * @param mediaId - The file.
 * @param name - What the film or episode is called.
 */
const TitleChapters = ({ mediaId, name }: TitleChaptersProps) => {
  const isThere = useServerHas('chapters.titles') === true;
  const chapters = useQuery({ ...playbackQueries.chapters(mediaId), enabled: isThere });
  const [isEditing, setIsEditing] = useState(false);

  if (!isThere) {
    return null;
  }

  return (
    <Card title={say('common.chapters')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-body text-sm text-muted">
          {chapters.data === undefined
            ? null
            : chapters.data.length === 0
              ? say('screens.adminArea.chapterTitles.noChapters')
              : sayCount('common.count.chapters', chapters.data.length)}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setIsEditing(true);
          }}
        >
          {say('screens.adminArea.chapterTitles.editTitles')}
        </Button>
      </div>
      <ChapterTitlesDialog
        of={isEditing ? { kind: 'media', id: mediaId } : null}
        name={name}
        onClose={() => {
          setIsEditing(false);
        }}
      />
    </Card>
  );
};

TitleChapters.displayName = 'TitleChapters';

export { TitleChapters };
