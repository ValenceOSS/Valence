import type { SegmentKind } from "@ValenceContracts/schemas/MediaSegment";
import { CREDITS_BOUNDS, INTRO_BOUNDS } from "@ValenceServer/segments/SegmentProvider";

const SEPARATORS = /\s*[:|/–—]\s*|\s+-\s+/u;

const BRACKETS = /[()[\]{}【】「」『』]/gu;

const LATIN_MARKS = /[̀-ͯ]/gu;

const PUNCTUATION = /[\s_.,;!?#'’"“”«»*~+-]+/gu;

const NUMBERED_START =
  /^(?:(?:chapter|chap|ch|part|scene|kapitel|chapitre|capitulo|capitolo|hoofdstuk|rozdział|глава) ?)?\d+ ?/u;

const NUMBERED_END = /^(.*\D) ?\d+$/u;

const WAYS_TO_PLAY = String.raw`(?: (?:song|theme|theme song|music|sequence|credits|titles|title|animation|movie|tune))?`;

const INTRO_NAME = new RegExp(
  String.raw`^(?:(?:intro|opening|op|vorspann|apertura|abertura|sigla iniziale|オープニング|片头|片頭|오프닝|заставка)${WAYS_TO_PLAY}|(?:main|opening) titles?(?: sequence)?|title sequence|theme (?:song|tune|music)|generique (?:de debut|d ouverture)|creditos (?:iniciales|de apertura)|sigla di apertura|titoli di testa|片头曲|片頭曲|начальные титры)$`,
  "u",
);

const CREDITS_NAME = new RegExp(
  String.raw`^(?:(?:ending|ed|outro|abspann|エンディング|片尾|엔딩)${WAYS_TO_PLAY}|(?:end|closing|final) (?:credits?|titles|credits? roll)|credits? roll|endcards|generique de fin|creditos (?:finales|de cierre)|sigla (?:finale|di chiusura)|titoli di coda|片尾曲|финальные титры|aftiteling|napisy koncowe)$`,
  "u",
);

const EITHER_END = /^(?:credits?|titles|generique|creditos|sigla|титры)$/u;

const RECAP_NAME =
  /^(?:recap|previously(?: on .+)?|last time(?: on .+)?|(?:the )?story so far|previous episode|zusammenfassung|recapitulatif|riassunto|anteriormente(?: en .+)?|前回のあらすじ|あらすじ|前情提要)$/u;

const PREVIEW_NAME =
  /^(?:preview|pv|sneak peek|coming (?:up|soon)|next (?:time|on|episode)(?: .+)?|teaser|trailer|次回予告|予告|下集预告)$/u;

type Heard = SegmentKind | "eitherEnd";

/**
 * Reads one part of a chapter's name, with its numbering, punctuation and accents taken off, as what
 * it says the chapter is.
 *
 * @param part - The part, already in lower case.
 * @returns What it names, or null where it names none of them.
 */
const heardIn = (part: string): Heard | null => {
  const bare = part
    .normalize("NFKD")
    .replace(LATIN_MARKS, "")
    .normalize("NFC")
    .replace(PUNCTUATION, " ")
    .trim()
    .replace(NUMBERED_START, "")
    .replace(NUMBERED_END, "$1")
    .trim();

  if (INTRO_NAME.test(bare)) {
    return "intro";
  }

  if (CREDITS_NAME.test(bare)) {
    return "credits";
  }

  if (EITHER_END.test(bare)) {
    return "eitherEnd";
  }

  if (RECAP_NAME.test(bare)) {
    return "recap";
  }

  return PREVIEW_NAME.test(bare) ? "preview" : null;
};

/**
 * Says what a chapter is from its name and where it starts — "Intro", "OP1", "Chapter 02 - Opening",
 * "End Credits", "ED: song", "[SponsorBlock]: Endcards/Credits", in any case or spacing — so
 * "Credits" near the start is the opening credits and near the end the closing ones.
 *
 * @param title - The chapter's name, where it has one.
 * @param startSeconds - Where it starts.
 * @param durationSeconds - How long the file runs.
 * @returns The kind of stretch it is, or null where its name says none.
 */
const kindOfChapter = (
  title: string | null,
  startSeconds: number,
  durationSeconds: number,
): SegmentKind | null => {
  const isEarly = startSeconds <= durationSeconds * INTRO_BOUNDS.maxStartFraction;
  const isLate = startSeconds >= durationSeconds * CREDITS_BOUNDS.minStartFraction;
  const heard = (title ?? "")
    .toLowerCase()
    .replace(BRACKETS, " : ")
    .split(SEPARATORS)
    .flatMap((part) => {
      const one = heardIn(part);

      if (one === "eitherEnd") {
        return isEarly ? ["intro" as const] : isLate ? ["credits" as const] : [];
      }

      return one === null ? [] : [one];
    });
  const wanted: readonly SegmentKind[] = isEarly
    ? ["intro", "recap", "credits", "preview"]
    : ["credits", "preview", "intro", "recap"];

  return wanted.find((kind) => heard.includes(kind)) ?? null;
};

export { kindOfChapter };
