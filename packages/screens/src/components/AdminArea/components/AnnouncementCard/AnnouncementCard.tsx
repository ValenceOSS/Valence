import { Fragment, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Info as InfoIcon, TriangleAlert as TriangleAlertIcon } from '@keyline-icons/react/fill';
import {
  Bold as BoldIcon,
  Code as CodeIcon,
  EyeOff as EyeOffIcon,
  Italic as ItalicIcon,
  Link as LinkIcon,
  List as ListIcon,
  Quote as QuoteIcon,
  Strikethrough as StrikethroughIcon,
  Underline as UnderlineIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { SelectField } from '@ValenceUI/SelectField';
import { TextField } from '@ValenceUI/TextField';
import { PanelCard } from '@ValenceUI/PanelCard';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { AnnouncementNotice } from '@ValenceScreens/components/AnnouncementNotice/AnnouncementNotice';
import { announcementQueries } from '@ValenceClient/query/announcementQueries';
import { postAnnouncement } from '@ValenceClient/announcements/postAnnouncement';
import { ANNOUNCEMENT_LIMIT } from '@ValenceContracts/schemas/Announcement';
import type { AnnouncementSeverity } from '@ValenceContracts/schemas/Announcement';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { formatSelection } from './formatSelection';
import type { Formatting } from './formatSelection.types';
import { say } from '@ValenceI18n/say';

const HOUR_MS = 3_600_000;

const TOOLS: readonly {
  formatting: Formatting;
  label: () => string;
  icon: IconGlyph;
  group: number;
}[] = [
  {
    formatting: 'bold',
    label: () => say('client.playback.nameCaptionWeight.bold'),
    icon: BoldIcon,
    group: 0,
  },
  {
    formatting: 'italic',
    label: () => say('screens.adminArea.announcementCard.italic'),
    icon: ItalicIcon,
    group: 0,
  },
  {
    formatting: 'underline',
    label: () => say('screens.adminArea.announcementCard.underline'),
    icon: UnderlineIcon,
    group: 0,
  },
  {
    formatting: 'strike',
    label: () => say('screens.adminArea.announcementCard.strikethrough'),
    icon: StrikethroughIcon,
    group: 0,
  },
  {
    formatting: 'code',
    label: () => say('screens.adminArea.announcementCard.code'),
    icon: CodeIcon,
    group: 1,
  },
  {
    formatting: 'spoiler',
    label: () => say('screens.adminArea.announcementCard.spoiler'),
    icon: EyeOffIcon,
    group: 1,
  },
  {
    formatting: 'quote',
    label: () => say('screens.adminArea.announcementCard.quote'),
    icon: QuoteIcon,
    group: 2,
  },
  {
    formatting: 'list',
    label: () => say('screens.adminArea.announcementCard.bulletedList'),
    icon: ListIcon,
    group: 2,
  },
  {
    formatting: 'link',
    label: () => say('screens.adminArea.announcementCard.addALink'),
    icon: LinkIcon,
    group: 3,
  },
];

const SHORTCUTS: Readonly<Record<string, Formatting>> = { b: 'bold', i: 'italic', u: 'underline' };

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
 * A toolbar over the message formats what is chosen in it, as a word processor's does, and takes
 * the same shortcuts — bold, italic and underline with the command or control key — so nobody has
 * to know the marks the formatting is written with.
 */
const AnnouncementCard = () => {
  const cache = useQueryClient();
  const current = useQuery(announcementQueries.current());
  const [text, setText] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('info');
  const [lasts, setLasts] = useState<Lasts>('forever');
  const [isPosting, setIsPosting] = useState(false);
  const up = current.data ?? null;
  const area = useRef<HTMLTextAreaElement>(null);

  const format = (formatting: Formatting) => {
    const box = area.current;

    if (box === null) {
      return;
    }

    const next = formatSelection(
      { text, start: box.selectionStart, end: box.selectionEnd },
      formatting,
      ANNOUNCEMENT_LIMIT,
    );

    setText(next.text);
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(next.start, next.end);
    });
  };

  useEffect(() => {
    const box = area.current;

    if (box === null) {
      return undefined;
    }

    const press = (event: KeyboardEvent) => {
      const formatting =
        event.metaKey || event.ctrlKey ? SHORTCUTS[event.key.toLowerCase()] : undefined;

      if (formatting !== undefined) {
        event.preventDefault();
        format(formatting);
      }
    };

    box.addEventListener('keydown', press);

    return () => {
      box.removeEventListener('keydown', press);
    };
  });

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
    <PanelCard
      title={say('screens.announcementBanner.announcement')}
      actions={
        <PanelCardInfo
          label={say('screens.adminArea.statStrip.aboutLabel', {
            label: say('screens.announcementBanner.announcement'),
          })}
          detail={say('screens.adminArea.announcementCard.shownOverEveryPage')}
        />
      }
      isFlush
    >
      <div className="flex flex-col gap-5 p-4 sm:p-5">
        {up === null ? null : (
          <section
            aria-label={say('screens.adminArea.announcementCard.upNow')}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-text-muted">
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

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-text">
              {say('screens.adminArea.sessionCard.message')}
            </span>
            <div
              role="toolbar"
              aria-label={say('screens.adminArea.announcementCard.formatting')}
              className="flex flex-wrap items-center gap-0.5"
            >
              {TOOLS.map((tool, at) => (
                <Fragment key={tool.formatting}>
                  {at > 0 && TOOLS[at - 1]?.group !== tool.group ? (
                    <span aria-hidden className="mx-1 h-4 w-px bg-[var(--surface-line)]" />
                  ) : null}
                  <Button
                    variant="ghost"
                    size="xs"
                    isIconOnly
                    label={tool.label()}
                    className="rounded-md"
                    onClick={() => {
                      format(tool.formatting);
                    }}
                  >
                    <Icon of={tool.icon} size={15} />
                  </Button>
                </Fragment>
              ))}
            </div>
          </div>
          <TextField
            label={say('screens.adminArea.sessionCard.message')}
            isLabelHidden
            areaRef={area}
            value={text}
            placeholder={say('screens.adminArea.announcementCard.serverRestarting')}
            onValueChange={(next) => {
              setText(next.slice(0, ANNOUNCEMENT_LIMIT));
            }}
            rows={2}
            isGrowing
          />
          <div className="flex items-start justify-between gap-3 text-xs text-text-muted">
            <span>{say('screens.adminArea.announcementCard.messageDetail')}</span>
            <span className="shrink-0 tabular-nums">
              {say('common.doneOfTotal', {
                done: text.length.toString(),
                total: ANNOUNCEMENT_LIMIT.toString(),
              })}
            </span>
          </div>
        </div>

        <section
          aria-label={say('screens.adminArea.mediaTitlePage.showInTheApp')}
          className="flex flex-col gap-2"
        >
          <span className="text-xs font-medium text-text-muted">
            {say('screens.adminArea.mediaTitlePage.showInTheApp')}
          </span>
          <AnnouncementNotice
            severity={severity}
            text={
              text.trim() === '' ? say('screens.adminArea.announcementCard.serverRestarting') : text
            }
            isPlaceholder={text.trim() === ''}
          />
        </section>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[var(--surface-line)] pt-4">
          <SegmentedRow
            size="sm"
            tone="accent"
            label={say('screens.adminArea.addLibraryDialog.type')}
            items={[
              {
                id: 'info',
                label: say('screens.adminArea.announcementCard.news'),
                icon: InfoIcon,
                iconClassName: 'text-text-muted',
              },
              {
                id: 'warning',
                label: say('screens.adminArea.announcementCard.warning'),
                icon: TriangleAlertIcon,
                iconClassName: 'text-highlight',
              },
              {
                id: 'critical',
                label: say('screens.adminArea.announcementCard.urgent'),
                icon: TriangleAlertIcon,
                iconClassName: 'text-danger',
              },
            ]}
            value={severity}
            onSelect={(picked) => {
              if (isASeverity(picked)) {
                setSeverity(picked);
              }
            }}
          />

          <SelectField
            size="sm"
            label={say('screens.adminArea.announcementCard.showsFor')}
            isLabelHidden
            options={[
              { id: 'forever', label: say('screens.adminArea.announcementCard.untilTakenDown') },
              { id: 'hour', label: say('screens.adminArea.announcementCard.forAnHour') },
              { id: 'day', label: say('screens.adminArea.announcementCard.forADay') },
              { id: 'week', label: say('screens.adminArea.announcementCard.forAWeek') },
            ]}
            value={lasts}
            onSelect={(picked) => {
              if (isALength(picked)) {
                setLasts(picked);
              }
            }}
          />

          <div className="ms-auto flex items-center gap-3">
            {up === null ? null : (
              <span className="text-xs text-text-muted">
                {say('screens.adminArea.announcementCard.replacesAnyUpNow')}
              </span>
            )}
            <Button
              variant="confirm"
              size="sm"
              isLoading={isPosting}
              disabled={isPosting || text.trim() === ''}
              onClick={() => {
                const forMs = LASTS[lasts];

                send({
                  text: text.trim(),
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
    </PanelCard>
  );
};

AnnouncementCard.displayName = 'AnnouncementCard';

export { AnnouncementCard };
