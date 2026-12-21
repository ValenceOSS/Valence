import sharp from 'sharp';

const LONGEST_EDGE = 1024;

const QUALITY = 82;

const MOVING_EDGE = 512;

const MOVING_QUALITY = 70;

/**
 * Makes the picture a face is shown with from what was uploaded: turned the way the camera said it
 * was held, no larger than a face is ever drawn on the largest screen, saved as WebP, and with
 * everything else the file carried — the camera, the time, where it was taken — left behind. An
 * animated picture keeps moving, kept smaller and saved more lightly, since every frame is carried.
 *
 * @param body - The uploaded picture.
 * @returns The processed picture.
 * @throws If the picture cannot be read.
 */
const processFace = async (body: Uint8Array): Promise<Uint8Array> => {
  const isMoving = ((await sharp(body, { animated: true }).metadata()).pages ?? 1) > 1;
  const edge = isMoving ? MOVING_EDGE : LONGEST_EDGE;

  return new Uint8Array(
    await sharp(body, { animated: true })
      .rotate()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: isMoving ? MOVING_QUALITY : QUALITY })
      .toBuffer(),
  );
};

export { processFace };
