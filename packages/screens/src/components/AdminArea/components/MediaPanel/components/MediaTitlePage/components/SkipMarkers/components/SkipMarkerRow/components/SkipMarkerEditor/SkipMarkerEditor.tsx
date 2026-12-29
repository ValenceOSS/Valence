import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { secondsOfClock } from '@ValenceCore/functions/secondsOfClock';
import { nameOfChapter } from '@ValenceClient/playback/nameOfChapter';
import { clockToTheTenth } from '@ValenceScreens/admin/clockToTheTenth';
import type { SkipMarkerEditorProps } from './SkipMarkerEditor.types';
import { say } from '@ValenceI18n/say';

/**
 * Changes one skip marker by hand: its start and end typed to the tenth of a second or filled from
 * one of the file's chapters, set, turned off or given back to detection, on the file alone or on
 * every episode of its season.
 *
 * @param span - Where it runs now, to start from.
 * @param chapters - The file's chapters.
 * @param isEpisode - Whether the season can be marked alike.
 * @param hasOverride - Whether something was set by hand to go back from.
 * @param isBusy - Whether a change is being saved.
 * @param onSave - Sets it, or turns it off with no span.
 * @param onClear - Goes back to what detection found.
 * @param onCancel - Leaves it as it was.
 */
const SkipMarkerEditor = ({
  span,
  chapters,
  isEpisode,
  hasOverride,
  isBusy,
  onSave,
  onClear,
  onCancel,
}: SkipMarkerEditorProps) => {
  const [start, setStart] = useState(span === null ? '' : clockToTheTenth(span.startSeconds));
  const [end, setEnd] = useState(span === null ? '' : clockToTheTenth(span.endSeconds));
  const [isWholeSeason, setIsWholeSeason] = useState(false);
  const startSeconds = secondsOfClock(start);
  const endSeconds = secondsOfClock(end);
  const isReadable = startSeconds !== null && endSeconds !== null && endSeconds > startSeconds;
  const options = chapters.map((chapter, at) => ({
    id: at.toString(),
    label: say('screens.adminArea.skipMarkers.chapterRunsFromTo', {
      name: nameOfChapter(chapter, at + 1),
      start: clockToTheTenth(chapter.startSeconds),
      end: clockToTheTenth(chapter.endSeconds),
    }),
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <Field label={say('screens.adminArea.skipMarkers.startsAt')} className="w-32">
          <Input size="sm" placeholder="0:00" value={start} onValueChange={setStart} />
        </Field>
        <Field label={say('screens.adminArea.skipMarkers.endsAt')} className="w-32">
          <Input size="sm" placeholder="0:00" value={end} onValueChange={setEnd} />
        </Field>
        {options.length === 0 ? null : (
          <Field label={say('screens.adminArea.skipMarkers.fillFromAChapter')} className="w-64">
            <Select
              size="sm"
              value=""
              placeholder={say('screens.adminArea.skipMarkers.fillFromAChapter')}
              onValueChange={(id) => {
                if (id !== null) {
                  ((id) => {
                    const chapter = chapters[Number(id)];

                    if (chapter !== undefined) {
                      setStart(clockToTheTenth(chapter.startSeconds));
                      setEnd(clockToTheTenth(chapter.endSeconds));
                    }
                  })(id);
                }
              }}
            >
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </Field>
        )}
      </div>
      {isReadable || (start === '' && end === '') ? null : (
        <p className="font-body text-xs text-error">
          {say('screens.adminArea.skipMarkers.writeAsAClock')}
        </p>
      )}
      {isEpisode ? (
        <Checkbox
          label={say('screens.adminArea.skipMarkers.everyEpisodeOfThisSeason')}
          description={say('screens.adminArea.skipMarkers.forASeasonWhoseIntrosLineUp')}
          checked={isWholeSeason}
          onCheckedChange={setIsWholeSeason}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={isBusy}
          disabled={!isReadable}
          onClick={() => {
            if (startSeconds !== null && endSeconds !== null) {
              onSave({ startSeconds, endSeconds }, isWholeSeason);
            }
          }}
        >
          {say('common.save')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy}
          onClick={() => {
            onSave(null, isWholeSeason);
          }}
        >
          {say('common.turnOff')}
        </Button>
        {hasOverride ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={() => {
              onClear(isWholeSeason);
            }}
          >
            {say('screens.adminArea.skipMarkers.goBackToDetection')}
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" disabled={isBusy} onClick={onCancel}>
          {say('common.cancel')}
        </Button>
      </div>
    </div>
  );
};

SkipMarkerEditor.displayName = 'SkipMarkerEditor';

export { SkipMarkerEditor };
