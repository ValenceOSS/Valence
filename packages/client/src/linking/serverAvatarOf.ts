import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import type { Avatar } from '@ValenceContracts/schemas/ViewerProfile';

/**
 * What a server's face is drawn as, in the shape a profile's is: the picture its admin gave it, or
 * else its initial in its colour.
 *
 * @param hasPicture - Whether it has a picture.
 * @returns The face to draw.
 */
const serverAvatarOf = (hasPicture: boolean): Avatar =>
  hasPicture
    ? { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false }
    : { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED };

export { serverAvatarOf };
