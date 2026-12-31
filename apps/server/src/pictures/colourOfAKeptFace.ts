import { colourOfAFace } from "@ValenceServer/pictures/colourOfAFace";
import { readFace } from "@ValenceServer/pictures/readFace";

/**
 * Works out a colour from a face the server keeps, as it is shown framed.
 *
 * @param directory - Where the faces are kept.
 * @param name - The face's name as stored.
 * @returns The colour as `#rrggbb`, or nothing where the face is gone or cannot be read as a still.
 */
const colourOfAKeptFace = async (directory: string, name: string): Promise<string | null> => {
  const face = await readFace(directory, name, true);

  return face === null ? null : colourOfAFace(face.body);
};

export { colourOfAKeptFace };
