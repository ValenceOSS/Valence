import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { alignTranslation } from "@ValenceI18n/alignTranslation";
import { LANGUAGES } from "@ValenceI18n/LANGUAGES";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { readWords } from "@ValenceI18n/readWords";
import { sortWords } from "@ValenceI18n/sortWords";

const englishPath = join(LOCALES, "en.json");
const notesPath = join(LOCALES, "notes.json");
const english = sortWords(readWords(englishPath));
const notes = sortWords(readWords(notesPath));
const written: string[] = [englishPath, notesPath];

writeFileSync(englishPath, JSON.stringify(english));
writeFileSync(notesPath, JSON.stringify(notes));

for (const language of LANGUAGES.filter((tag) => tag !== "en")) {
  const path = join(LOCALES, `${language}.json`);

  writeFileSync(path, JSON.stringify(alignTranslation(english, readWords(path))));
  written.push(path);
}

execFileSync("oxfmt", written, { stdio: "inherit" });
