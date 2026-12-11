import { DEFAULT_RELEASE_TYPES } from '@ValenceContracts/schemas/MediaRequest';
import { notify } from '@ValenceUI/notify';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Checkbox } from '@ValenceUI/Checkbox';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { SelectField } from '@ValenceUI/SelectField';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import {
  approveMediaRequest,
  changeMediaRequest,
} from '@ValenceClient/requests/fetchMediaRequests';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { libraryKindsFor } from '@ValenceContracts/functions/libraryKindsFor';
import { ReleaseTypeChooser } from '@ValenceScreens/components/ReleaseTypeChooser/ReleaseTypeChooser';
import { BookFormatChooser } from '@ValenceScreens/components/BookFormatChooser/BookFormatChooser';
import { bookFormatsFor } from '@ValenceContracts/functions/bookFormatsFor';
import { bookFormatsHeldBy } from '@ValenceContracts/functions/bookFormatsHeldBy';
import { SeasonChooser } from '@ValenceScreens/components/SeasonChooser/SeasonChooser';
import type { BookFormat, ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import type { ApproveRequestDialogProps } from './ApproveRequestDialog.types';
import { say } from '@ValenceI18n/say';

const THE_LIBRARYS = 'library';

/**
 * Approving a request, having looked it over first: which profile its releases are judged by,
 * which library it will be filed into, and — for a series or an artist — which seasons or which
 * kinds of record are watched for, and for music whether lossy albums already held are upgraded to
 * lossless. Whatever was changed is saved before it is approved, so nothing
 * is fetched against the old answer. The same choices edit a request already approved, saved
 * without approving anything.
 *
 * @param request - The request, or nothing while the dialog is closed.
 * @param isEditing - Whether it only edits the request, which is approved already.
 * @param onClose - Called when it is dismissed.
 * @param onApproved - Told once it is approved, or saved.
 */
const ApproveRequestDialog = ({
  request,
  isEditing = false,
  onClose,
  onApproved,
}: ApproveRequestDialogProps) => {
  const profiles = useQuery(requestsQueries.profiles());
  const libraries = useQuery(libraryQueries.all());
  const [profileId, setProfileId] = useState<string | null>(null);
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [seasons, setSeasons] = useState<number[] | null>(null);
  const [followsNew, setFollowsNew] = useState(false);
  const [releaseTypes, setReleaseTypes] = useState<ReleaseType[] | null>(null);
  const [bookFormats, setBookFormats] = useState<BookFormat[] | null>(null);
  const [isLossless, setIsLossless] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);

  if (request === null && opened !== null) {
    setOpened(null);
  }

  if (request !== null && request.id !== opened) {
    setOpened(request.id);
    setProfileId(request.profileId);
    setLibraryId(request.libraryId);
    setSeasons(request.seasons);
    setFollowsNew(request.seasons === null || request.followsNewSeasons);
    setReleaseTypes(request.releaseTypes);
    setBookFormats(request.bookFormats ?? null);
    setIsLossless(request.upgradesToLossless === true);
    setProblem(null);
  }

  const isMusic = request !== null && isMusicRequest(request.kind);

  const qualities = [
    { id: THE_LIBRARYS, label: say('common.theLibrarysOwnProfile') },
    ...(profiles.data ?? [])
      .filter((profile) => profile.kind === (isMusic ? 'music' : 'video'))
      .map((profile) => ({ id: profile.id, label: profile.name })),
  ];

  const into = (libraries.data ?? []).find((entry) => entry.id === libraryId);
  const shownFormats = bookFormats ?? ['ebook'];

  const places =
    request === null
      ? []
      : (libraries.data ?? [])
          .filter(
            (entry) =>
              libraryKindsFor(request.kind, true).includes(entry.kind) && entry.takesRequests,
          )
          .map((entry) => ({ id: entry.id, label: entry.name }));

  const title =
    request === null
      ? say('screens.adminArea.approveRequestDialog.approveThisRequest')
      : isEditing
        ? say('screens.adminArea.approveRequestDialog.editTitle', { title: request.title })
        : say('screens.adminArea.approveRequestDialog.approveTitle', { title: request.title });

  const approve = () => {
    if (request === null) {
      return;
    }

    const changed = {
      ...(profileId === request.profileId ? {} : { profileId }),
      ...(libraryId === request.libraryId || libraryId === null ? {} : { libraryId }),
      ...(seasons === request.seasons ? {} : { seasons }),
      ...(followsNew === (request.seasons === null || request.followsNewSeasons)
        ? {}
        : { followsNewSeasons: followsNew }),
      ...(releaseTypes === request.releaseTypes || releaseTypes === null ? {} : { releaseTypes }),
      ...(isLossless === (request.upgradesToLossless === true)
        ? {}
        : { upgradesToLossless: isLossless }),
      ...(bookFormats === (request.bookFormats ?? null) ||
      bookFormats === null ||
      bookFormats.length === 0
        ? {}
        : { bookFormats }),
    };

    setIsApproving(true);
    setProblem(null);

    void (
      Object.keys(changed).length === 0
        ? Promise.resolve({ refusal: null })
        : changeMediaRequest(request.id, changed)
    )
      .then((changing) =>
        changing.refusal === null
          ? isEditing
            ? Promise.resolve({ value: request, refusal: null })
            : approveMediaRequest(request.id)
          : Promise.resolve({ value: null, refusal: changing.refusal }),
      )
      .then(({ value, refusal }) => {
        if (value === null) {
          setProblem(
            refusal?.message ?? say('screens.adminArea.approveRequestDialog.itCouldNotBeApproved'),
          );

          return;
        }

        notify.worked(
          isEditing
            ? say('screens.adminArea.approveRequestDialog.savedTitle', { title: request.title })
            : say('common.approvedTitle', { title: request.title }),
        );
        onApproved(value);
        onClose();
      })
      .finally(() => {
        setIsApproving(false);
      });
  };

  return (
    <DialogCompanion label={title} isOpen={request !== null} onClose={onClose}>
      <DialogTitle
        size="compact"
        title={title}
        {...(isEditing
          ? {}
          : { detail: say('screens.adminArea.approveRequestDialog.itIsSearchedForAsSoon') })}
      />

      <DialogContent className="flex flex-col gap-4">
        {isMusic ? null : (
          <SelectField
            label={say('common.quality')}
            description={say('common.theProfileItsReleasesAreJudged')}
            options={qualities}
            value={profileId ?? THE_LIBRARYS}
            onSelect={(next) => {
              setProfileId(next === THE_LIBRARYS ? null : next);
            }}
            placeholder={say('common.theLibrarysOwnProfile')}
          />
        )}

        {places.length < 2 ? null : (
          <SelectField
            label={say('common.library')}
            description={say('screens.adminArea.approveRequestDialog.whereItIsFiledOnceIt')}
            options={places}
            value={libraryId ?? ''}
            onSelect={setLibraryId}
            placeholder={say('screens.adminArea.approveRequestDialog.chooseALibrary')}
          />
        )}

        {request?.kind !== 'artist' ? null : (
          <ReleaseTypeChooser
            value={releaseTypes ?? [...DEFAULT_RELEASE_TYPES]}
            onChange={setReleaseTypes}
          />
        )}

        {!isMusic ? null : (
          <Checkbox
            label={say('screens.adminArea.approveRequestDialog.upgradeLossyAlbumsToLossless')}
            description={say('screens.adminArea.approveRequestDialog.albumsYouHaveAsMp3AreFetched')}
            checked={isLossless}
            onCheckedChange={setIsLossless}
          />
        )}

        {request?.kind !== 'book' ? null : (
          <BookFormatChooser
            value={into === undefined ? shownFormats : bookFormatsFor(shownFormats, into.kind)}
            onChange={setBookFormats}
            {...(into === undefined ? {} : { offered: bookFormatsHeldBy(into.kind) })}
          />
        )}

        {request?.kind !== 'series' || request.tmdbId === null ? null : (
          <SeasonChooser
            tmdbId={request.tmdbId}
            seasons={seasons}
            onChange={setSeasons}
            followsNew={followsNew}
            onFollowsNew={setFollowsNew}
          />
        )}
      </DialogContent>

      <DialogFooter
        note={problem}
        dismiss={{ onChoose: onClose }}
        confirm={{
          label: isEditing ? say('common.save') : say('common.approve'),
          onChoose: approve,
          isLoading: isApproving,
        }}
      />
    </DialogCompanion>
  );
};

ApproveRequestDialog.displayName = 'ApproveRequestDialog';

export { ApproveRequestDialog };
