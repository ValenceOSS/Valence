import type { Message } from "@ValenceI18n/MessageSchema";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setLog } from "mupdf";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openPortableDocument } from "@ValenceServer/books/openPortableDocument";

const OBJECTS = [
  "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
  "2 0 obj<</Type/Pages/Kids[3 0 R 5 0 R]/Count 2>>endobj",
  "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]/Contents 4 0 R>>endobj",
  ["4 0 obj<</Length 23>>stream", "0 0 1 rg 0 0 99 99 re f", "endstream", "endobj"].join("\n"),
  "5 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 100]/Contents 4 0 R>>endobj",
];

const HEADER = "%PDF-1.4\n";

const STARTS = OBJECTS.reduce<number[]>(
  (starts, object, at) => [...starts, (starts[at] ?? 0) + object.length + 1],
  [HEADER.length],
);

const A_DOCUMENT = [
  HEADER,
  ...OBJECTS.map((object) => `${object}\n`),
  `xref\n0 ${(OBJECTS.length + 1).toString()}\n`,
  "0000000000 65535 f \n",
  ...STARTS.slice(0, OBJECTS.length).map(
    (start) => `${start.toString().padStart(10, "0")} 00000 n \n`,
  ),
  `trailer<</Size ${(OBJECTS.length + 1).toString()}/Root 1 0 R>>\n`,
  `startxref\n${(STARTS.at(-1) ?? 0).toString()}\n%%EOF\n`,
].join("");

let where = "";

let path = "";

beforeAll(async () => {
  where = await mkdtemp(join(tmpdir(), "valence-pdf-"));
  path = join(where, "a.pdf");

  await writeFile(path, A_DOCUMENT);
});

afterAll(async () => {
  await rm(where, { recursive: true, force: true });
});

/**
 * Opens the test document as a book of drawn pages, which a document without words always is.
 *
 * @returns The book, or nothing where it opened as anything else.
 */
const openDrawn = async () => {
  const opened = await openPortableDocument(path);

  return opened?.layout === "fixed" ? opened : null;
};

describe("openPortableDocument", () => {
  it("counts the pages a document holds", async () => {
    expect((await openDrawn())?.pageCount).toBe(2);
  });

  it("draws a page, since a document holds instructions rather than pictures", async () => {
    const page = await (await openDrawn())?.readPage(0);

    expect(page?.contentType).toBe("image/png");

    const drawn = page ?? null;

    expect(drawn === null ? "" : Buffer.from(drawn.bytes.slice(1, 4)).toString("latin1")).toBe(
      "PNG",
    );
  });

  it("says nothing of a page past the end", async () => {
    expect(await (await openDrawn())?.readPage(9)).toBeNull();
  });

  it("says nothing of a page before the beginning", async () => {
    expect(await (await openDrawn())?.readPage(-1)).toBeNull();
  });

  it("will not open a file that is not a document, which MuPDF complains of as it tries", async () => {
    const wrong = join(where, "not.pdf");

    await writeFile(wrong, "this is not a document");

    const reasons: Message[] = [];
    const complaints: string[] = [];

    setLog((complaint) => complaints.push(complaint));

    try {
      expect(await openPortableDocument(wrong, (reason) => reasons.push(reason))).toBeNull();
    } finally {
      setLog(null);
    }

    expect(reasons.map((reason) => reason.code)).toStrictEqual([
      "server.library.unreadable.damaged",
    ]);
    expect(complaints).toContain("format error: cannot find version marker");
  });

  it("will not open a file that is not there", async () => {
    expect(await openPortableDocument(join(where, "missing.pdf"))).toBeNull();
  });
});
