/**
 * Regression tests against the official Nepal Rajpatra (Gazette) notices:
 *   - BS 2080: Part 5, Vol. 72, No. 65 (published BS 2079-12-02)
 *   - BS 2081: Part 5, Vol. 73, No. 54, Notice 1 (published BS 2080-10-29;
 *     Notice 2 cancels the 2080 Janayuddha Diwas holiday on Falgun 1)
 *   - BS 2083: Part 5, Vol. 75, No. 67 (published BS 2082-11-18)
 *
 * The fixture (test/fixtures/gazette-holidays.json) was transcribed by hand
 * from those notices. For every dated holiday it must hold that:
 *   1. the BS date converted with the library's own converter lands on the
 *      weekday printed in the Gazette, and
 *   2. the holiday is present in NEPALI_HOLIDAYS[year] on that month/day
 *      (ranges such as Dashain/Tihar are checked on every day of the range).
 * Cancelled entries must be absent. BS 2082 has no Gazette on hand and is
 * intentionally not covered here.
 */
import { describe, it, expect } from "vitest";
import { convertBStoAD, convertADtoBS } from "../../src/core/converter";
import { NEPALI_HOLIDAYS } from "../../src/data/holidays.data";
import { BS_MONTH_DATA } from "../../src/data/months.data";
import type { NepaliHoliday } from "../../src/types";
import gazetteJson from "../fixtures/gazette-holidays.json";

interface GazetteDate {
  month: number;
  day: number;
  weekday: string;
}

interface GazetteHoliday {
  month?: number;
  day?: number;
  weekday?: string;
  scope?: string;
  ref?: string;
  name_en: string;
  cancelled?: boolean;
  from?: GazetteDate;
  to?: GazetteDate;
}

interface GazetteYear {
  source: { volume: number; number: number; date_bs: string };
  holidays: GazetteHoliday[];
}

interface GazetteFixture {
  years: Record<string, GazetteYear>;
}

const fixture = gazetteJson as unknown as GazetteFixture;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

// Words that appear in many holiday names and must not count as a match
// on their own (e.g. "Gaura Parva" must match Gaura, not any other Parva).
const GENERIC_TOKENS = new Set([
  "day",
  "parva",
  "holiday",
  "festival",
  "national",
  "international",
  "the",
  "of",
  "and",
]);

function tokenize(name: string): Set<string> {
  const withoutParenthetical = name.replace(/\(.*?\)/g, " ");
  const tokens = withoutParenthetical
    .toLowerCase()
    .replace(/z(?=\s|$)/g, "z ") // "Gen-Z" -> keep "gen" and "z" separate
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .map((t) => (t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t))
    .filter((t) => !GENERIC_TOKENS.has(t));
  return new Set(tokens);
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  // Gazette transliterations differ slightly from the library labels
  // (e.g. "Raksha" vs "Rakshya", "Ubhauli" vs "Ubauli").
  return a.length >= 5 && editDistance(a, b) <= 1;
}

/**
 * Does a library holiday name correspond to a Gazette entry name?
 * True when a significant (non-generic) token matches, tolerating a
 * one-edit spelling variant. This is what makes swapped dates fail:
 * e.g. in 2081 "Jitiya" must be on Ashwin 9, not Ashwin 1 (Indra Jatra).
 */
function namesMatch(fixtureName: string, libraryName: string): boolean {
  const fixtureTokens = tokenize(fixtureName);
  const libraryTokens = tokenize(libraryName);
  for (const ft of fixtureTokens) {
    for (const lt of libraryTokens) {
      if (tokensMatch(ft, lt)) return true;
    }
  }
  return false;
}

function weekdayOfBSDate(year: number, month: number, day: number): string {
  const ad = convertBStoAD(year, month, day);
  // Derive the weekday from the converter's calendar date (UTC-normalized
  // so the host timezone cannot shift it), exactly as the converter tests do.
  const utcWeekday = new Date(Date.UTC(ad.getFullYear(), ad.getMonth(), ad.getDate())).getUTCDay();
  return WEEKDAYS[utcWeekday];
}

function findHoliday(
  year: number,
  month: number,
  day: number,
  fixtureName: string,
): NepaliHoliday | undefined {
  return (NEPALI_HOLIDAYS[year] ?? []).find(
    (h) => h.month === month && h.day === day && namesMatch(fixtureName, h.name),
  );
}

function expectWeekdayMatchesGazette(year: number, date: GazetteDate, entryName: string): void {
  expect(
    weekdayOfBSDate(year, date.month, date.day),
    `${entryName} on BS ${year}-${date.month}-${date.day}`,
  ).toBe(date.weekday);
}

describe("Nepal Rajpatra Gazette holidays", () => {
  for (const [yearString, yearData] of Object.entries(fixture.years)) {
    const year = Number(yearString);
    const { volume, number, date_bs } = yearData.source;

    describe(`BS ${year} — Vol. ${volume}, No. ${number} (${date_bs})`, () => {
      for (const entry of yearData.holidays) {
        const label =
          entry.from && entry.to
            ? `${entry.name_en} (${entry.from.month}/${entry.from.day}–${entry.to.month}/${entry.to.day})`
            : `${entry.name_en} (${entry.month}/${entry.day})`;

        it(label, () => {
          // Range entries (Dashain, Tihar): check both printed endpoints.
          if (entry.from && entry.to) {
            expectWeekdayMatchesGazette(year, entry.from, entry.name_en);
            expectWeekdayMatchesGazette(year, entry.to, entry.name_en);

            // ...and require a matching holiday on every day of the range.
            const startAD = convertBStoAD(year, entry.from.month, entry.from.day);
            const endAD = convertBStoAD(year, entry.to.month, entry.to.day);
            const cursor = new Date(startAD.getFullYear(), startAD.getMonth(), startAD.getDate());
            const end = new Date(endAD.getFullYear(), endAD.getMonth(), endAD.getDate());
            while (cursor <= end) {
              const bs = convertADtoBS(cursor);
              expect(
                findHoliday(bs.year, bs.month, bs.day, entry.name_en),
                `${entry.name_en} missing on BS ${bs.year}-${bs.month}-${bs.day}`,
              ).toBeDefined();
              cursor.setDate(cursor.getDate() + 1);
            }
            return;
          }

          if (entry.month === undefined || entry.day === undefined || !entry.weekday) {
            throw new Error(`Malformed fixture entry: ${JSON.stringify(entry)}`);
          }

          expectWeekdayMatchesGazette(
            year,
            { month: entry.month, day: entry.day, weekday: entry.weekday },
            entry.name_en,
          );

          if (entry.cancelled) {
            // Published, then cancelled (2081 Notice 2): intentionally absent.
            const present = (NEPALI_HOLIDAYS[year] ?? []).some(
              (h) => h.month === entry.month && h.day === entry.day,
            );
            expect(present, `${entry.name_en} must be absent on BS ${year}-${entry.month}-${entry.day}`).toBe(false);
            return;
          }

          const found = findHoliday(year, entry.month, entry.day, entry.name_en);
          expect(found, `${entry.name_en} missing on BS ${year}-${entry.month}-${entry.day}`).toBeDefined();

          // Gazette entries explicitly marked office-open must carry that
          // scope in the library data (e.g. Martyrs Day 2080, clause 8(ग)).
          if (entry.scope === "office-open") {
            expect(found?.scope).toBe("office-open");
          }
        });
      }
    });
  }
});

describe("BS 2081 month lengths", () => {
  it("matches the corrected table and totals 366 days", () => {
    // Poush is 29 (not 30) and Chaitra is 31 (not 30) in BS 2081; every
    // Gazette weekday from Magh onwards proves this.
    const expected = [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31];
    expect(BS_MONTH_DATA[2081]).toEqual(expected);
    expect(BS_MONTH_DATA[2081].reduce((a, b) => a + b, 0)).toBe(366);
  });
});
