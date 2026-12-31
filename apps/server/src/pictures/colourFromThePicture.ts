import { isColouredByItsPicture } from "@ValenceContracts/functions/isColouredByItsPicture";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { colourOfAKeptFace } from "@ValenceServer/pictures/colourOfAKeptFace";

const FACES_COLOURED_AT_ONCE = 4;

/**
 * Sets a face's colour from its picture, where its colour comes from its picture, the picture can
 * be read and the colour it gives is not the one it has; any other face keeps the colour it has.
 *
 * @param directory - Where the faces are kept.
 * @param face - The face as it was read: its picture's name, its colour and what it is drawn with.
 * @param write - Stores the colour unless the face's picture changed since it was read, given the
 *   picture's name as read, and says whether it did.
 * @returns Whether its colour was set.
 */
const colourFromThePicture = async (
  directory: string,
  face: {
    photoPath: string | null;
    colour: string | null;
    avatar: ViewerProfile["avatar"] | null;
  },
  write: (colour: string, photoPath: string) => Promise<boolean>,
): Promise<boolean> => {
  if (face.photoPath === null || face.avatar === null || !isColouredByItsPicture(face.avatar)) {
    return false;
  }

  const colour = await colourOfAKeptFace(directory, face.photoPath);

  return colour === null || colour === face.colour ? false : write(colour, face.photoPath);
};

export { FACES_COLOURED_AT_ONCE, colourFromThePicture };
