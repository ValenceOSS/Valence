import { describe, expect, it } from "vitest";
import { t } from "@ValenceI18n/t";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";

describe("hoursInWords", () => {
  it("says minutes under an hour", () => {
    expect(hoursInWords(0.8)).toBe(t("common.count.minutesShort", { count: 48 }));
  });

  it("says whole hours alone", () => {
    expect(hoursInWords(12)).toBe(t("common.count.hoursShort", { count: 12 }));
  });

  it("says hours and the minutes over", () => {
    expect(hoursInWords(1 + 20 / 60)).toBe(
      t("client.books.describeLength.hoursHOverMin", { hours: "1", over: "20" }),
    );
  });

  it("rounds to the nearest minute, so a minute short of an hour is still minutes", () => {
    expect(hoursInWords(59.4 / 60)).toBe(t("common.count.minutesShort", { count: 59 }));
    expect(hoursInWords(59.6 / 60)).toBe(t("common.count.hoursShort", { count: 1 }));
  });
});
