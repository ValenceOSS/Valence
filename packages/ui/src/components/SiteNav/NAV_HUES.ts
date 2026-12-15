const NAV_HUES: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  product: [
    [40, 22, 120],
    [92, 66, 255],
    [186, 84, 240],
    [255, 122, 172],
    [255, 200, 150],
  ],
  resources: [
    [8, 44, 96],
    [22, 112, 214],
    [36, 186, 214],
    [118, 228, 190],
    [222, 250, 204],
  ],
  community: [
    [96, 20, 64],
    [214, 54, 96],
    [255, 116, 72],
    [255, 186, 76],
    [255, 236, 170],
  ],
};

export { NAV_HUES };
