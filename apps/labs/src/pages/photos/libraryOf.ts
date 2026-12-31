import type { PhotoGroup } from "@ValenceLabs/core/components/PhotoGrid/PhotoGrid.types";
import type { LibraryPhoto } from "@ValenceLabsSite/pages/photos/LibraryPhoto.types";
import { SHOTS } from "@ValenceLabsSite/pages/photos/SHOTS";

const CAMERAS = ["iPhone 16 Pro", "Pixel 9", "Fujifilm X100VI", "Sony A7 IV"] as const;
const SETTINGS = [
  "ƒ/1.8 · 1/240s · ISO 64",
  "ƒ/2.0 · 1/120s · ISO 200",
  "ƒ/5.6 · 1/500s · ISO 100",
] as const;
const DAY_MS = 86_400_000;
const LAST_DAY = Date.UTC(2025, 11, 20);

const dayTitle = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });

/** A made-up photo library of about the size asked for, a few days of photos at a time going back from December 2025, drawn from the lab's own photos so it looks like a real one. */
const libraryOf = (size: number): { groups: PhotoGroup[]; photos: LibraryPhoto[] } => {
  const groups: PhotoGroup[] = [];
  const photos: LibraryPhoto[] = [];
  let day = LAST_DAY;
  let n = 0;
  for (let outing = 0; photos.length < size; outing += 1) {
    const count = 4 + ((outing * 7) % 23);
    const date = new Date(day);
    const year = String(date.getUTCFullYear());
    const title = `${dayTitle.format(date)}${year === "2025" ? "" : ` ${year}`}`;
    const shots: LibraryPhoto[] = Array.from(
      { length: Math.min(count, size - photos.length) },
      (_, k) => {
        const shot = SHOTS[(outing * 5 + k) % SHOTS.length]!;
        n += 1;
        const kind =
          n % 11 === 0 ? "video" : n % 17 === 0 ? "live" : n % 23 === 0 ? "burst" : "photo";
        return {
          id: `p${n}`,
          src: `/photos/${shot.file}`,
          large: `/photos/${shot.file.replace(".webp", "-w1600.webp")}`,
          width: shot.width,
          height: shot.height,
          alt: shot.alt,
          placeholder: shot.blur,
          tones: shot.tones,
          kind,
          duration: kind === "video" ? `0:${String(8 + (n % 50)).padStart(2, "0")}` : undefined,
          favourite: n % 9 === 0,
          taken: fullDate.format(new Date(day + (9 + (k % 10)) * 3_600_000 + k * 420_000)),
          place: shot.place,
          camera: CAMERAS[outing % CAMERAS.length]!,
          settings: SETTINGS[n % SETTINGS.length]!,
        };
      },
    );
    photos.push(...shots);
    groups.push({
      id: `d${outing}`,
      title,
      place: shots[0]?.place,
      month: monthName.format(date),
      year,
      photos: shots,
    });
    day -= (1 + ((outing * 3) % 6)) * DAY_MS;
  }
  return { groups, photos };
};

export { libraryOf };
