import { useState } from 'react';
import { Gif as GifIcon, ImagePlus as UploadIcon, Type as LetterIcon } from '@keyline-icons/react';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { ChoiceTile } from '@ValenceLabs/core/components/ChoiceTile/ChoiceTile';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const POSTERS = [
  '/art/interstellar-poster-w640.webp',
  '/art/dune-part-two-poster-w640.webp',
  '/art/arrival-poster-w640.webp',
  '/art/inception-poster-w640.webp',
];

const ChoiceTilePage = () => {
  const [hasPicture, setHasPicture] = useState(true);

  return (
    <Section
      title="ChoiceTile"
      note="A large tile that opens a choice: a picture, a border, a theme, or where a picture comes from. It shows what is chosen now, or a picture behind its name, and offers taking the choice away from its corner on hover or focus."
    >
      <Demo title="Picture and where it comes from" wide>
        <div className="grid max-w-md grid-cols-2 gap-3">
          <ChoiceTile
            label="Change picture"
            onClick={() => undefined}
            {...(hasPicture
              ? {
                  removeLabel: 'Remove picture',
                  onRemove: () => {
                    setHasPicture(false);
                  },
                }
              : {})}
          >
            <Avatar
              name="Marques"
              src={hasPicture ? POSTERS[0] : null}
              size="xl"
              className="size-20"
            />
          </ChoiceTile>

          <ChoiceTile
            label="Choose GIF"
            showsLabel
            icon={GifIcon}
            onClick={() => undefined}
            backdrop={
              <span className="grid grid-cols-2 grid-rows-2 *:size-full *:object-cover">
                {POSTERS.map((poster) => (
                  <img key={poster} alt="" src={poster} />
                ))}
              </span>
            }
          />

          <ChoiceTile
            label="Upload image"
            showsLabel
            icon={UploadIcon}
            shape="wide"
            onClick={() => undefined}
          />

          <ChoiceTile
            label="Use a letter"
            showsLabel
            icon={LetterIcon}
            shape="wide"
            onClick={() => undefined}
          />
        </div>
      </Demo>
    </Section>
  );
};
ChoiceTilePage.displayName = 'ChoiceTilePage';

export { ChoiceTilePage };
