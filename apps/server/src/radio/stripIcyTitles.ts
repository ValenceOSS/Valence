const TITLE = /StreamTitle='([^']*)'/u;

/**
 * Takes the song titles a radio stream carries out of its audio: a stream asked for them sends a
 * block of text after every so many bytes of sound, saying what is playing, which a player cannot
 * play. Each title is told as it comes, and only the sound is passed on.
 *
 * @param every - How many bytes of sound come between one block and the next.
 * @param onTitle - Told each title, or null where the block names none.
 * @returns A stream that keeps the sound and drops the blocks.
 */
const stripIcyTitles = (
  every: number,
  onTitle: (title: string | null) => void,
): TransformStream<Uint8Array, Uint8Array> => {
  let soundLeft = every;
  let isReadingLength = false;
  let textLeft = 0;
  let text: number[] = [];

  return new TransformStream({
    transform: (chunk, controller) => {
      let at = 0;

      while (at < chunk.length) {
        if (soundLeft > 0) {
          const take = Math.min(soundLeft, chunk.length - at);

          controller.enqueue(chunk.subarray(at, at + take));
          at += take;
          soundLeft -= take;
          isReadingLength = soundLeft === 0;
        } else if (isReadingLength) {
          textLeft = (chunk[at] ?? 0) * 16;
          at += 1;
          isReadingLength = false;
          text = [];
          soundLeft = textLeft === 0 ? every : 0;
        } else {
          const take = Math.min(textLeft, chunk.length - at);

          text.push(...chunk.subarray(at, at + take));
          at += take;
          textLeft -= take;

          if (textLeft === 0) {
            const said = TITLE.exec(new TextDecoder().decode(new Uint8Array(text)))?.[1]?.trim();

            onTitle(said === undefined || said === '' ? null : said);
            soundLeft = every;
          }
        }
      }
    },
  });
};

export { stripIcyTitles };
