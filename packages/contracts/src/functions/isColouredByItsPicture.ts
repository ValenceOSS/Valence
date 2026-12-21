import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

/**
 * Whether a profile's colour is worked out from its picture rather than chosen: an uploaded
 * picture gives its colour, an animated one from its first frame, while a video, a drawn avatar, an
 * orb, a sketch and an initial leave it to whoever the profile is.
 *
 * @param avatar - What the profile is drawn with.
 * @returns Whether its colour comes from its picture.
 */
const isColouredByItsPicture = (avatar: ViewerProfile['avatar']): boolean =>
  avatar.kind === 'photo' && !avatar.isVideo;

export { isColouredByItsPicture };
