import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { lightFlag } from "@ValenceServer/music/editors/lightFlag";

const EDGE = 600;

const COUNTRY = /^[A-Z]{2}$/;

const WORLD = "GL";

type FlagCovers = {
  read: (country: string) => Promise<Uint8Array | null>;
  forget: () => Promise<void>;
};

/**
 * The ground the world's chart is drawn on in place of a flag: a soft grey rising to white.
 *
 * @returns The ground, as red, green and blue bytes.
 */
const worldGround = (): Uint8Array => {
  const ground = new Uint8Array(EDGE * EDGE * 3);

  for (let y = 0; y < EDGE; y += 1) {
    for (let x = 0; x < EDGE; x += 1) {
      const shade = Math.round(110 + 130 * ((x + y) / (2 * EDGE)));

      ground.fill(shade, (y * EDGE + x) * 3, (y * EDGE + x) * 3 + 3);
    }
  }

  return ground;
};

/**
 * The covers of the countries' charts: each country's flag, read from flagcdn.com, squared, tiled and lit
 * the way Valence draws them, and the world's chart on a ground of its own. Each is made once and
 * kept on this server's disk.
 *
 * @param options - Where to keep them, the way out to the web, and what to tell of each one made.
 * @returns The covers, and a way to throw every one away to be drawn again.
 */
const createFlagCovers = ({
  directory,
  web,
  onMade = () => undefined,
}: {
  directory: string;
  web: Pick<MusicWeb, "bytes">;
  onMade?: (country: string) => void;
}): FlagCovers => ({
  forget: () => rm(directory, { recursive: true, force: true }),
  read: async (country) => {
    const code = country.toUpperCase();

    if (code !== WORLD && !COUNTRY.test(code)) {
      return null;
    }

    const file = join(directory, `${code}-tiles-10.jpg`);
    const kept = await readFile(file).catch(() => null);

    if (kept !== null) {
      return new Uint8Array(kept);
    }

    let flag: Uint8Array;

    if (code === WORLD) {
      flag = worldGround();
    } else {
      const read = await web.bytes(`https://flagcdn.com/w640/${code.toLowerCase()}.png`);

      if (read === null) {
        return null;
      }

      flag = new Uint8Array(
        await sharp(read).resize(EDGE, EDGE, { fit: "cover" }).removeAlpha().raw().toBuffer(),
      );
    }

    const seed = [...code].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    const cover = new Uint8Array(
      await sharp(lightFlag(flag, EDGE, seed), { raw: { width: EDGE, height: EDGE, channels: 3 } })
        .jpeg({ quality: 86 })
        .toBuffer(),
    );

    await mkdir(directory, { recursive: true });
    await writeFile(file, cover);
    onMade(code);

    return cover;
  },
});

export type { FlagCovers };

export { createFlagCovers };
