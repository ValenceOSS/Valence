import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Info as InfoIcon, TriangleAlert as TriangleAlertIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { RichTextInput } from '@ValenceLabs/core/components/RichTextInput/RichTextInput';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { AnnouncementNotice } from '@ValenceScreens/components/AnnouncementNotice/AnnouncementNotice';
import { announcementQueries } from '@ValenceClient/query/announcementQueries';
import { postAnnouncement } from '@ValenceClient/announcements/postAnnouncement';
import { trimMessage } from '@ValenceCore/functions/trimMessage';
import { ANNOUNCEMENT_LIMIT } from '@ValenceContracts/schemas/Announcement';
import type { AnnouncementSeverity } from '@ValenceContracts/schemas/Announcement';
import { say } from '@ValenceI18n/say';

const HOUR_MS = 3_600_000;

const LASTS = {
  forever: null,
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
} as const;

type Lasts = keyof typeof LASTS;

/**
 * Whether a choice is one of the lengths an announcement can stay up for.
 *
 * @param id - The choice.
 * @returns Whether it is one.
 */
const isALength = (id: string): id is Lasts => id in LASTS;

/**
 * Whether a choice is one of the severities an announcement can have.
 *
 * @param id - The choice.
 * @returns Whether it is one.
 */
const isASeverity = (id: string): id is AnnouncementSeverity =>
  id === 'info' || id === 'warning' || id === 'critical';

/**
 * Where an administrator puts an announcement up for everybody, over whatever each of them is
 * doing, and takes it down again: what it says, how serious it is and how long it stays up, with
 * the one up now shown above so it can be replaced or withdrawn. What is being written is drawn
 * beneath exactly as everybody will see it, in the colour of how serious it is, before it is posted.
 * The message shows its formatting as it is written, as a word processor does, so nobody has to
 * know the marks the formatting is written with.
 */
const AnnouncementCard = () => {
  const cache = useQueryClient();
  const current = useQuery(announcementQueries.current());
  const [text, setText] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('info');
  const [lasts, setLasts] = useState<Lasts>('forever');
  const [isPosting, setIsPosting] = useState(false);
  const up = current.data ?? null;

  const send = (draft: Parameters<typeof postAnnouncement>[0]) => {
    setIsPosting(true);

    void postAnnouncement(draft).then((done) => {
      setIsPosting(false);

      if (
        tellOutcome(
          draft === null
            ? say('screens.adminArea.announcementCard.announcementTakenDown')
            : say('screens.adminArea.announcementCard.announcementPosted'),
          done ? null : say('screens.adminArea.announcementCard.announcementCouldNotBeChanged'),
        )
      ) {
        setText('');
        void cache.invalidateQueries({ queryKey: announcementQueries.key });
      }
    });
  };

  return (
    <Card
      title={say('screens.announcementBanner.announcement')}
      actions={
        <PanelCardInfo
          label={say('screens.adminArea.statStrip.aboutLabel', {
            label: say('screens.announcementBanner.announcement'),
          })}
          detail={say('screens.adminArea.announcementCard.shownOverEveryPage')}
        />
      }
      padding="none"
    >
      <div className="flex flex-col">
        {up === null ? null : (
          <section
            aria-label={say('screens.adminArea.announcementCard.upNow')}
            className="flex flex-col gap-2 border-b border-line p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-muted">
                {say('screens.adminArea.announcementCard.upNow')}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={isPosting}
                onClick={() => {
                  send(null);
                }}
              >
                {say('screens.adminArea.announcementCard.takeItDown')}
              </Button>
            </div>
            <AnnouncementNotice severity={up.severity} text={up.text} />
          </section>
        )}

        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <Field
            label={say('screens.adminArea.sessionCard.message')}
            description={say('screens.adminArea.announcementCard.messageDetail')}
          >
            <RichTextInput
              aria-label={say('screens.adminArea.sessionCard.message')}
              value={text}
              onValueChange={setText}
              limit={ANNOUNCEMENT_LIMIT}
              placeholder={say('screens.adminArea.announcementCard.serverRestarting')}
              disabled={isPosting}
            />
          </Field>

          <section
            aria-label={say('screens.adminArea.mediaTitlePage.showInTheApp')}
            className="flex flex-col gap-2"
          >
            <span className="text-xs font-medium text-muted">
              {say('screens.adminArea.mediaTitlePage.showInTheApp')}
            </span>
            <AnnouncementNotice
              severity={severity}
              text={text === '' ? say('screens.adminArea.announcementCard.serverRestarting') : text}
              isPlaceholder={text === ''}
            />
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 sm:px-5">
          <div className="w-36 shrink-0">
            <Select
              size="sm"
              aria-label={say('screens.adminArea.addLibraryDialog.type')}
              value={severity}
              onValueChange={(picked) => {
                if (picked !== null && isASeverity(picked)) {
                  setSeverity(picked);
                }
              }}
            >
              <SelectItem value="info" icon={InfoIcon}>
                {say('screens.adminArea.announcementCard.news')}
              </SelectItem>
              <SelectItem value="warning" icon={TriangleAlertIcon}>
                {say('screens.adminArea.announcementCard.warning')}
              </SelectItem>
              <SelectItem value="critical" icon={TriangleAlertIcon}>
                {say('screens.adminArea.announcementCard.urgent')}
              </SelectItem>
            </Select>
          </div>

          <div className="w-48 shrink-0">
            <Select
              size="sm"
              aria-label={say('screens.adminArea.announcementCard.showsFor')}
              value={lasts}
              onValueChange={(picked) => {
                if (picked !== null && isALength(picked)) {
                  setLasts(picked);
                }
              }}
            >
              <SelectItem value="forever">
                {say('screens.adminArea.announcementCard.untilTakenDown')}
              </SelectItem>
              <SelectItem value="hour">
                {say('screens.adminArea.announcementCard.forAnHour')}
              </SelectItem>
              <SelectItem value="day">
                {say('screens.adminArea.announcementCard.forADay')}
              </SelectItem>
              <SelectItem value="week">
                {say('screens.adminArea.announcementCard.forAWeek')}
              </SelectItem>
            </Select>
          </div>

          <div className="ms-auto flex items-center gap-3">
            {up === null ? null : (
              <span className="text-xs text-muted">
                {say('screens.adminArea.announcementCard.replacesAnyUpNow')}
              </span>
            )}
            <Button
              variant="primary"
              size="sm"
              loading={isPosting}
              disabled={isPosting || trimMessage(text) === ''}
              onClick={() => {
                const forMs = LASTS[lasts];

                send({
                  text: trimMessage(text),
                  severity,
                  endsAt: forMs === null ? null : new Date(Date.now() + forMs).toISOString(),
                });
              }}
            >
              {say('screens.adminArea.announcementCard.post')}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

AnnouncementCard.displayName = 'AnnouncementCard';

export { AnnouncementCard };
