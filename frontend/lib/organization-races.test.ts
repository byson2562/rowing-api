import { describe, expect, it } from "vitest";

import { crewLabel, racesByYear } from "./organization-races";
import type { ResultRecord } from "./results-core";

let id = 0;
const row = (extra: Partial<ResultRecord> = {}): ResultRecord => ({
  id: ++id,
  year: 2026,
  competition_name: "大会",
  event_name: "男子エイト",
  final_group: "Final A",
  crew_name: "A大学",
  organization: "A大学",
  rank: 1,
  time_seconds: 400,
  time_display: "6:40.00",
  ...extra
});

describe("racesByYear", () => {
  it("年と大会は新しい順、出場の無い年は出さない", () => {
    const years = racesByYear([
      row({ year: 2024, competition_name: "春" }),
      row({ competition_name: "春" }),
      row({ competition_name: "秋" })
    ]);
    expect(years.map((y) => [y.year, y.competitions.map((c) => c.competition)])).toEqual([
      [2026, ["秋", "春"]],
      [2024, ["春"]]
    ]);
  });

  it("Final A を先に、着順の良い順に並べ、Final B の1着は優勝に数えない", () => {
    const [year] = racesByYear([
      row({ final_group: "Final B", rank: 1, event_name: "女子ペア" }),
      row({ rank: 3, event_name: "男子フォア" }),
      row({ rank: 1 })
    ]);
    expect(year?.competitions[0]?.rows.map((r) => [r.final_group, r.rank])).toEqual([
      ["Final A", 1],
      ["Final A", 3],
      ["Final B", 1]
    ]);
    expect([year?.count, year?.gold, year?.silver, year?.bronze]).toEqual([3, 1, 0, 1]);
  });
});

describe("crewLabel", () => {
  it("団体名と同じクルー名は繰り返さない", () => {
    expect(crewLabel(row())).toBeNull();
    expect(crewLabel(row({ crew_name: "A大学B" }))).toBe("A大学B");
  });
});
