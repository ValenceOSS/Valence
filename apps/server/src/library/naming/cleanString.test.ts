import { describe, expect, it } from "vitest";
import { cleanString } from "@ValenceServer/library/naming/cleanString";

const CLEANED: [string, string][] = [
  ["Super movie 480p.mp4", "Super movie"],
  ["Super movie Multi.mp4", "Super movie"],
  ["Super movie 480p 2001.mp4", "Super movie"],
  ["Super movie [480p].mp4", "Super movie"],
  ["480 Super movie [tmdbid=12345].mp4", "480 Super movie"],
  ["Crouching.Tiger.Hidden.Dragon.4k.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.UltraHD.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.UHD.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.HDR.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.HDC.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon-HDC.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.BDrip.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.BDrip-HDC.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Crouching.Tiger.Hidden.Dragon.4K.UltraHD.HDR.BDrip-HDC.mkv", "Crouching.Tiger.Hidden.Dragon"],
  ["Last.Call.for.Nowhere.WEB-DL.1080p", "Last.Call.for.Nowhere"],
  ["Super movie WEBDL-1080p.mkv", "Super movie"],
  ["Super movie WEBRip-2160p.mkv", "Super movie"],
  ["Super movie Remux-1080p.mkv", "Super movie"],
  ["Super movie Bluray-2160p Remux.mkv", "Super movie"],
  ["Super movie SDTV.mkv", "Super movie"],
  ["Super movie Raw-HD.mkv", "Super movie"],
  ["Super movie BR-DISK.mkv", "Super movie"],
  ["Super movie WORKPRINT.mkv", "Super movie"],
  ["Super movie [1080p][WEBDL][x264][EAC3 5.1].mkv", "Super movie"],
  ["[OldFansubs] Made in Abyss - 13 [720p].mkv", "Made in Abyss"],
  [
    "[Tsundere] Kore wa Zombie Desu ka of the Dead [BDRip h264 1920x1080 FLAC]",
    "Kore wa Zombie Desu ka of the Dead",
  ],
  ["[Kumo-raws] Jujutsu Kaisen - 03 [720p][Multiple Subtitle].mkv", "Jujutsu Kaisen"],
  ["[OCN] 애타는 로맨스 720p-NEXT", "애타는 로맨스"],
  ["[tvN] 혼술남녀.E01-E16.720p-NEXT", "혼술남녀"],
  ["[tvN] 연애말고 결혼 E01~E16 END HDTV.H264.720p-WITH", "연애말고 결혼"],
  [
    "2026年01月10日23時00分00秒-[新]TRIGUN　STARGAZE[字].mp4",
    "2026年01月10日23時00分00秒-[新]TRIGUN　STARGAZE",
  ],
];

const LEFT_ALONE: [string][] = [
  [""],
  ["Super movie(2009).mp4"],
  ["[rec].mkv"],
  ["American.Psycho.mkv"],
  ["American Psycho.mkv"],
  ["The Unknown.mkv"],
  ["Run lola run (lola rennt) (2009).mp4"],
  ["2026年01月05日00時55分00秒-[新]違国日記【ＡＮｉＭｉＤＮｉＧＨＴ！！！】＃１.mp4"],
];

describe("cleanString", () => {
  it.each(CLEANED)("cleans %j to %j", (input, cleaned) => {
    expect(cleanString(input)).toBe(cleaned);
  });

  it.each(LEFT_ALONE)("leaves %j alone", (input) => {
    expect(cleanString(input)).toBeNull();
  });

  it("finishes at once on a name made of many bracket groups that no pattern ends", () => {
    const name = `Movie ${"[a] ".repeat(60)}x`;
    const started = performance.now();

    cleanString(name);

    expect(performance.now() - started).toBeLessThan(500);
  });
});
