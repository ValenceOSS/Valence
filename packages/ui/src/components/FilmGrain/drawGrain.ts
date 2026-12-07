const TILE_PX = 180;

/**
 * Draws a small tile of grey noise, to be repeated as film grain over whatever sits beneath it.
 *
 * @returns The tile as an image address, or nothing where the browser cannot draw it.
 */
const drawGrain = (): string | null => {
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');

  if (pen === null) {
    return null;
  }

  canvas.width = TILE_PX;
  canvas.height = TILE_PX;

  const tile = pen.createImageData(TILE_PX, TILE_PX);

  for (let at = 0; at < tile.data.length; at += 4) {
    const shade = Math.floor(Math.random() * 256);

    tile.data[at] = shade;
    tile.data[at + 1] = shade;
    tile.data[at + 2] = shade;
    tile.data[at + 3] = 255;
  }

  pen.putImageData(tile, 0, 0);

  return canvas.toDataURL('image/png');
};

export { drawGrain };
