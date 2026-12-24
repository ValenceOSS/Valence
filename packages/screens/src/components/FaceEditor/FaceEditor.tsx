import { drawingToShow } from '@ValenceClient/profiles/drawingToShow';
import { useSettledValue } from '@ValenceClient/profiles/useSettledValue';
import { useEffect, useRef, useState } from 'react';
import {
  Dice5 as SurpriseIcon,
  Gif as GifIcon,
  ImagePen as ReframeIcon,
  ImagePlus as UploadIcon,
  FaceLaugh as DrawnIcon,
  Type as LetterIcon,
} from '@keyline-icons/react';
import { useQuery } from '@tanstack/react-query';
import { ChoiceTile } from '@ValenceLabs/core/components/ChoiceTile/ChoiceTile';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { cn } from '@ValenceLabs/core/functions/cn';
import { gifQueries } from '@ValenceClient/query/gifQueries';
import { pictureOfGif } from '@ValenceClient/gifs/pictureOfGif';
import { GifSearch } from '@ValenceScreens/components/FaceEditor/components/GifSearch/GifSearch';
import { PHOTO_TYPES } from '@ValenceScreens/components/FaceEditor/components/PhotoStudio/PHOTO_TYPES';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { randomId } from '@ValenceClient/platform/randomId';
import { PROFILE_GRADIENTS } from '@ValenceClient/profiles/PROFILE_GRADIENTS';
import {
  AVATAR_STYLES,
  PROFILE_COLOURS,
  profileAvatarUrl,
} from '@ValenceContracts/schemas/ViewerProfile';
import { DrawnStudio } from '@ValenceScreens/components/FaceEditor/components/DrawnStudio/DrawnStudio';
import { FaceStage } from '@ValenceScreens/components/FaceEditor/components/FaceStage/FaceStage';
import { FaceSizes } from '@ValenceScreens/components/FaceEditor/components/FaceSizes/FaceSizes';
import { useFileAddress } from '@ValenceScreens/pictures/useFileAddress';
import { readPickedPicture } from '@ValenceScreens/pictures/readPickedPicture';
import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { LetterStudio } from '@ValenceScreens/components/FaceEditor/components/LetterStudio/LetterStudio';
import { PhotoStudio } from '@ValenceScreens/components/FaceEditor/components/PhotoStudio/PhotoStudio';
import type {
  Avatar,
  PhotoFilter,
  PhotoFrame,
  ProfileColour,
} from '@ValenceContracts/schemas/ViewerProfile';
import { toneOfFilter } from '@ValenceContracts/functions/toneOfFilter';
import type { LetterFont } from '@ValenceContracts/schemas/LetterFont';
import { LETTER_FONTS, PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import type { DrawnStyle } from '@ValenceScreens/components/FaceEditor/components/DrawnStudio/DrawnStudio.types';
import type { FaceEditorProps } from './FaceEditor.types';
import { say } from '@ValenceI18n/say';

type View = 'source' | 'gif' | 'photo' | 'drawn' | 'letter';

const DEPTH: Record<View, number> = { source: 0, gif: 1, photo: 2, drawn: 2, letter: 2 };

const UNFRAMED: PhotoFrame = { zoom: 1, x: 0, y: 0 };

const SETTLES_AFTER = 250;

/**
 * One of a list, picked at random.
 *
 * @param list - What to pick from.
 * @returns One of them, or nothing from an empty list.
 */
const anyOf = <Item,>(list: readonly Item[]): Item | undefined =>
  list[Math.floor(Math.random() * list.length)];

/**
 * Choosing somebody's picture, the way a chat app does it: first where it comes from — an image
 * uploaded, a GIF found on KLIPY when the server has a key for it, a drawn character or their
 * initial, or the picture they have now to frame again — and then that one made right, a picture
 * placed in its circle and given a filter, a drawing or a letter styled, with the result shown
 * large and at the sizes Valence draws it. Nothing is saved from here: using a picture hands it
 * over, for whoever opened the editor to keep.
 *
 * @param isOpen - Whether the editor is showing.
 * @param onClose - Told it was put away without using anything.
 * @param profile - Whose face this is: a profile, or an account an administrator is changing, with
 *   where its photograph is read from.
 * @param start - The face as it is now.
 * @param onUse - Told the face to use.
 */
const FaceEditor = ({ isOpen, onClose, profile, start, onUse }: FaceEditorProps) => {
  const [view, setView] = useState<View>('source');
  const [photo, setPhoto] = useState<File | null>(
    start.avatar.kind === 'photo' ? start.photo : null,
  );
  const [preview, setPreview] = useState<File | null>(photo);
  const [filter, setFilter] = useState<PhotoFilter>(
    start.avatar.kind === 'photo' ? (start.avatar.filter ?? 'original') : 'original',
  );
  const [frame, setFrame] = useState<PhotoFrame>(
    start.avatar.kind === 'photo' ? (start.avatar.frame ?? UNFRAMED) : UNFRAMED,
  );
  const [isOnColour, setIsOnColour] = useState(
    start.avatar.kind === 'drawn' && start.avatar.isOnColour === true,
  );
  const [drawn, setDrawn] = useState<{ style: DrawnStyle; seed: string }>(
    start.avatar.kind === 'drawn'
      ? { style: start.avatar.style, seed: start.avatar.seed }
      : { style: 'adventurer', seed: profile.id },
  );
  const [colour, setColour] = useState<ProfileColour>(start.colour);
  const [colourTo, setColourTo] = useState<ProfileColour | null>(
    start.avatar.kind === 'initial' ? (start.avatar.colourTo ?? null) : null,
  );
  const [font, setFont] = useState<LetterFont>(
    start.avatar.kind === 'initial' ? start.avatar.font : PLUS_JAKARTA_SANS_AS_STORED,
  );
  const [isFetching, setIsFetching] = useState(false);
  const gifs = useQuery({ ...gifQueries.categories(), enabled: isOpen });

  const wasOpen = useRef(isOpen);
  const picks = useRef(0);

  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      picks.current += 1;
      setView('source');
      setIsFetching(false);
      setPhoto(start.avatar.kind === 'photo' ? start.photo : null);
      setPreview(start.avatar.kind === 'photo' ? start.photo : null);
      setFilter(start.avatar.kind === 'photo' ? (start.avatar.filter ?? 'original') : 'original');
      setFrame(start.avatar.kind === 'photo' ? (start.avatar.frame ?? UNFRAMED) : UNFRAMED);
      setDrawn(
        start.avatar.kind === 'drawn'
          ? { style: start.avatar.style, seed: start.avatar.seed }
          : { style: 'adventurer', seed: profile.id },
      );
      setFont(start.avatar.kind === 'initial' ? start.avatar.font : PLUS_JAKARTA_SANS_AS_STORED);
      setColour(start.colour);
      setColourTo(start.avatar.kind === 'initial' ? (start.avatar.colourTo ?? null) : null);
      setIsOnColour(start.avatar.kind === 'drawn' && start.avatar.isOnColour === true);
    }

    wasOpen.current = isOpen;
  }, [isOpen, start, profile.id]);

  const hadPhoto = profile.avatar.kind === 'photo';
  const settledColour = useSettledValue(colour, SETTLES_AFTER);
  const chosen = useFileAddress(view === 'photo' ? preview : null);
  const source =
    view === 'drawn'
      ? drawingToShow(drawn.style, drawn.seed, isOnColour ? settledColour : null)
      : profileAvatarUrl(profile);
  const photoIsVideo = photo === null && profile.avatar.kind === 'photo' && profile.avatar.isVideo;
  const placing =
    view !== 'photo' || photoIsVideo
      ? null
      : (chosen ?? (hadPhoto && photo === null ? source : null));
  const canReframe = profile.avatar.kind === 'photo' && !profile.avatar.isVideo;

  const avatar: Avatar =
    view === 'drawn'
      ? { kind: 'drawn', ...drawn, ...(isOnColour ? { isOnColour: true } : {}) }
      : view === 'letter'
        ? { kind: 'initial', font, ...(colourTo === null ? {} : { colourTo }) }
        : { kind: 'photo', isVideo: photoIsVideo, frame, hasFramedPicture: false, filter };

  const take = (file: File) => {
    picks.current += 1;

    const pick = picks.current;

    void readPickedPicture(file, PICTURE_LIMITS.face).then((read) => {
      if (pick !== picks.current) {
        return;
      }

      setIsFetching(false);

      if ('refusal' in read) {
        failed(read.refusal);

        return;
      }

      setPhoto(read.picture);
      setPreview(read.preview);
      setFrame(UNFRAMED);
      setFilter('original');
      setView('photo');
    });
  };

  const surprise = () => {
    const tint = anyOf(PROFILE_COLOURS) ?? colour;

    if (view === 'drawn') {
      setDrawn({ style: anyOf(AVATAR_STYLES) ?? drawn.style, seed: randomId().slice(0, 12) });
      setColour(tint);
      setColourTo(null);
      setIsOnColour(true);

      return;
    }

    const gradient = Math.random() < 0.5 ? anyOf(PROFILE_GRADIENTS) : undefined;

    setFont(anyOf(LETTER_FONTS) ?? font);
    setColour(gradient?.from ?? tint);
    setColourTo(gradient?.to ?? null);
  };

  const titles: Record<View, string> = {
    source: say('screens.faceEditor.selectAnImage'),
    gif: say('screens.faceEditor.chooseGif'),
    photo: say('screens.faceEditor.editImage'),
    drawn: say('screens.faceEditor.drawAnAvatar'),
    letter: say('screens.faceEditor.useALetter'),
  };

  const collage = (gifs.data?.categories ?? []).slice(0, 4);

  const editing =
    view === 'photo' ? (
      <PhotoStudio
        picture={placing}
        filter={filter}
        frame={frame}
        onFrame={setFrame}
        onFilter={setFilter}
      />
    ) : view === 'drawn' ? (
      <>
        <DrawnStudio
          step="picture"
          {...drawn}
          colour={colour}
          onChange={setDrawn}
          isOnColour={isOnColour}
          onColour={setColour}
          onClear={() => {
            setIsOnColour(false);
          }}
        />
        <DrawnStudio
          step="frame"
          {...drawn}
          colour={colour}
          onChange={setDrawn}
          isOnColour={isOnColour}
          onColour={(picked) => {
            setColour(picked);
            setColourTo(null);
            setIsOnColour(true);
          }}
          onClear={() => {
            setIsOnColour(false);
          }}
        />
      </>
    ) : (
      <>
        <LetterStudio
          step="picture"
          name={profile.name}
          colour={colour}
          colourTo={colourTo}
          font={font}
          onColour={setColour}
          onGradient={(from, to) => {
            setColour(from);
            setColourTo(to);
          }}
          onFont={setFont}
        />
        <LetterStudio
          step="frame"
          name={profile.name}
          colour={colour}
          colourTo={colourTo}
          font={font}
          onColour={(picked) => {
            setColour(picked);
            setColourTo(null);
          }}
          onGradient={(from, to) => {
            setColour(from);
            setColourTo(to);
          }}
          onFont={setFont}
        />
      </>
    );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      label={titles[view]}
      closeLabel={say('common.close')}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>{titles[view]}</DialogTitle>
      </DialogHeader>

      <DialogContent step={DEPTH[view]}>
        {view === 'source' ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <FileInput
                look="drop"
                aria-label={say('screens.faceEditor.uploadImage')}
                accept={PHOTO_TYPES}
                icon={UploadIcon}
                className={cn(
                  '[&>.v-file-drop]:h-full [&>.v-file-drop]:content-center',
                  gifs.data?.isOn === true ? 'aspect-square' : 'col-span-2 aspect-[5/2]',
                )}
                onFilesChange={(files) => {
                  const [file] = files;

                  if (file !== undefined) {
                    take(file);
                  }
                }}
              >
                <b>{say('screens.faceEditor.uploadImage')}</b>
              </FileInput>

              {gifs.data?.isOn === true ? (
                <ChoiceTile
                  label={say('screens.faceEditor.chooseGif')}
                  showsLabel
                  icon={GifIcon}
                  onClick={() => {
                    setView('gif');
                  }}
                  backdrop={
                    collage.length === 0 ? undefined : (
                      <span className="grid grid-cols-2 grid-rows-2 *:size-full *:object-cover">
                        {collage.map((category) => (
                          <img key={category.query} alt="" src={category.preview} />
                        ))}
                      </span>
                    )
                  }
                />
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {canReframe ? (
                <ChoiceTile
                  label={say('screens.faceEditor.editCurrentPicture')}
                  showsLabel
                  icon={ReframeIcon}
                  shape="wide"
                  onClick={() => {
                    setPhoto(null);
                    setPreview(null);
                    setView('photo');
                  }}
                />
              ) : null}

              <ChoiceTile
                label={say('screens.faceEditor.drawAnAvatar')}
                showsLabel
                icon={DrawnIcon}
                shape="wide"
                onClick={() => {
                  setView('drawn');
                }}
              />

              <ChoiceTile
                label={say('screens.faceEditor.useALetter')}
                showsLabel
                icon={LetterIcon}
                shape="wide"
                onClick={() => {
                  setView('letter');
                }}
              />
            </div>
          </div>
        ) : view === 'gif' ? (
          <GifSearch
            onPick={(gif) => {
              setIsFetching(true);

              void pictureOfGif(gif).then((file) => {
                if (file === null) {
                  setIsFetching(false);
                  failed(say('screens.faceEditor.gifs.couldNotGetIt'));

                  return;
                }

                take(file);
              });
            }}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-[15rem_minmax(0,1fr)]">
            <aside
              aria-label={say('screens.adminArea.mediaTitlePage.showInTheApp')}
              className="flex flex-col gap-4 sm:sticky sm:top-0 sm:self-start"
            >
              <FaceStage
                name={profile.name}
                colour={colour}
                avatar={avatar}
                source={source}
                pending={view === 'photo' ? preview : null}
                framing={
                  placing === null
                    ? null
                    : { picture: placing, frame, tone: toneOfFilter(filter), onFrame: setFrame }
                }
              />

              <FaceSizes
                name={profile.name}
                colour={colour}
                avatar={avatar}
                source={source}
                pending={view === 'photo' ? preview : null}
              />
            </aside>

            <div className="flex min-w-0 flex-col gap-5">{editing}</div>
          </div>
        )}
      </DialogContent>

      <DialogFooter
        lead={
          view === 'source' ? undefined : (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setView('source');
                }}
              >
                {say('common.back')}
              </Button>

              {view === 'drawn' || view === 'letter' ? (
                <Button variant="ghost" icon={SurpriseIcon} onClick={surprise}>
                  {say('screens.faceEditor.surpriseMe')}
                </Button>
              ) : null}
            </div>
          )
        }
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        {...(view === 'source' || view === 'gif'
          ? {}
          : {
              confirm: {
                label: say('screens.faceEditor.useThisFace'),
                loading: isFetching,
                disabled: view === 'photo' && photo === null && !canReframe,
                onChoose: () => {
                  onUse({ avatar, photo: view === 'photo' ? photo : null, colour });
                },
              },
            })}
      />
    </Dialog>
  );
};

FaceEditor.displayName = 'FaceEditor';

export { FaceEditor };
