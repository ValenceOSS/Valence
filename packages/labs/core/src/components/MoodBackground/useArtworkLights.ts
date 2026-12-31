import { useEffect, useState } from "react";
import { cardTintOf } from "@ValenceCore/functions/cardTintOf";
import { lightsOfPixels, READ_AT } from "@ValenceCore/pictures/lightsOfPixels";
import type { MoodLight } from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";

type Read = { lights: readonly MoodLight[]; tint: string | null };

const NOTHING: Read = { lights: [], tint: null };
const READ = new Map<string, Read>();

/** Reads a picture's lights, drawn small onto a canvas, and the tint a dialog takes from them; each picture is read once. */
const readPicture = (url: string): Promise<Read> => {
  const known = READ.get(url);
  if (known !== undefined) return Promise.resolve(known);
  const picture = new Image();
  picture.crossOrigin = "anonymous";
  picture.src = url;
  return picture.decode().then(() => {
    const canvas = document.createElement("canvas");
    canvas.width = READ_AT;
    canvas.height = READ_AT;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) return NOTHING;
    context.drawImage(picture, 0, 0, READ_AT, READ_AT);
    const lights = lightsOfPixels(context.getImageData(0, 0, READ_AT, READ_AT).data, READ_AT);
    const read = {
      lights,
      tint: cardTintOf(lights.map((light) => ({ colour: light.color, at: light.at }))),
    };
    READ.set(url, read);
    return read;
  });
};

/** The coloured lights a piece of artwork gives off, for a mood background, and the deep tint a dialog showing it takes on. */
const useArtworkLights = (url: string | null): Read => {
  const [read, setRead] = useState<Read>(() =>
    url === null ? NOTHING : (READ.get(url) ?? NOTHING),
  );
  useEffect(() => {
    if (url === null) {
      setRead(NOTHING);
      return undefined;
    }
    let current = true;
    readPicture(url).then(
      (next) => {
        if (current) setRead(next);
      },
      () => {
        if (current) setRead(NOTHING);
      },
    );
    return () => {
      current = false;
    };
  }, [url]);
  return read;
};

export { useArtworkLights };
