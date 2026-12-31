/**
 * The red, green and blue a CSS colour comes to, worked out by painting one pixel of it, so a
 * colour written in any form the browser knows can be used pixel by pixel; null where nothing can
 * be painted.
 *
 * @param colour - The colour, as CSS writes it.
 */
const rgbOf = (colour: string): [number, number, number] | null => {
  const probe = document.createElement("canvas");

  probe.width = 1;
  probe.height = 1;

  const context = probe.getContext("2d", { willReadFrequently: true });

  if (context === null) {
    return null;
  }

  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);

  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;

  return [red, green, blue];
};

export { rgbOf };
