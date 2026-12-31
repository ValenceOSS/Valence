import { and } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createDatabase } from "#dialect/createDatabase";
import { NOWHERE } from "#dialect/NOWHERE";
import { sqlAsPostgresQuotes } from "@ValenceServer/testing/sqlAsPostgresQuotes";
import { book } from "#dialect/Schema";
import { booksVisibleToViewer } from "@ValenceServer/visibility/booksVisibleToViewer";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

const WATCHER: Viewer = {
  kind: "account",
  accountId: "account-1",
  profileId: "profile-1",
  isAdministrator: false,
};

const asked = (viewer: Viewer): string => {
  const { db } = createDatabase(NOWHERE);

  return sqlAsPostgresQuotes(
    db
      .select({ id: book.id })
      .from(book)
      .where(and(booksVisibleToViewer(db, viewer)))
      .toSQL().sql,
  );
};

describe("which books a viewer can see", () => {
  it("keeps a book to the libraries the viewer is offered", () => {
    const sql = asked(WATCHER);

    expect(sql).toContain('"book"."libraryId" in (select "id" from "library"');
    expect(sql).toContain('"library_block"."libraryId" = "library"."id"');
    expect(sql).toContain('"hidden"."libraryId" = "library"."id"');
  });

  it("keeps the books of a library still locked to the viewer out of sight", () => {
    expect(asked({ ...WATCHER, lockedLibraries: ["locked-1"] })).toContain(
      '"book"."libraryId" not in ($',
    );
    expect(asked(WATCHER)).not.toContain("not in");
  });

  it("lets an administrator see the books of any library they have not hidden", () => {
    const sql = asked({ ...WATCHER, isAdministrator: true });

    expect(sql).not.toContain('"library_block"');
    expect(sql).toContain('"hidden"');
  });

  it("holds back from a guest only what comes from a server no longer linked", () => {
    const sql = asked({ kind: "guest", shareId: "share-1" });

    expect(sql).toContain('"linked_server"');
    expect(sql).not.toContain('"library_block"');
  });

  it("holds back from the server itself only a book whose every chapter has gone missing", () => {
    const sql = asked({ kind: "server" });

    expect(sql).not.toContain('"library"');
    expect(sql).toContain('"book_chapter"."missingSince" is null');
  });

  it("shows nobody a book whose every chapter has gone missing", () => {
    for (const viewer of [WATCHER, { kind: "guest", shareId: "share-1" } satisfies Viewer]) {
      expect(asked(viewer)).toContain('"book_chapter"."missingSince" is null');
    }
  });
});
