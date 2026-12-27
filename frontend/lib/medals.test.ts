import { describe, expect, it } from "vitest";

import { medalCounts, medalsByYear, organizationMedals, topGoldOrganizations, topMedalOrganizations } from "./medals";
import type { ResultRecord } from "./results-core";

let id = 0;
const row = (organization: string, rank: number, extra: Partial<ResultRecord> = {}): ResultRecord => ({
  id: ++id,
  year: 2026,
  competition_name: "大会",
  event_name: "男子エイト",
  final_group: "Final A",
  crew_name: organization,
  organization,
  rank,
  time_seconds: 400,
  time_display: "6:40.00",
  ...extra
});

describe("medalCounts / medalsByYear", () => {
  it("Final A の1〜3位だけを数え、Final B の1位は数えない", () => {
    const rows = [row("A", 1), row("A", 2), row("A", 3), row("A", 4), row("A", 1, { final_group: "Final B" })];
    expect(medalCounts(rows)).toEqual({ gold: 1, silver: 1, bronze: 1 });
  });

  it("記録の無い年も 0 で残す", () => {
    const years = medalsByYear([row("A", 1, { year: 2024 }), row("A", 2, { year: 2026 })], [2024, 2025, 2026]);
    expect(years.map((y) => [y.year, y.count, y.gold, y.silver])).toEqual([
      [2024, 1, 1, 0],
      [2025, 0, 0, 0],
      [2026, 1, 0, 1]
    ]);
  });
});

describe("organizationMedals", () => {
  it("優勝数、2〜3位の数の順に並べる", () => {
    const rows = [row("A", 2), row("A", 3), row("B", 1), row("C", 1), row("C", 2), row("D", 4)];
    expect(organizationMedals(rows)).toEqual([
      { organization: "C", gold: 1, others: 1 },
      { organization: "B", gold: 1, others: 0 },
      { organization: "A", gold: 0, others: 2 }
    ]);
  });
});

describe("topGoldOrganizations", () => {
  it("最後の団体と同じ優勝回数の団体を落とさない", () => {
    const rows = [row("A", 1), row("A", 1), row("B", 1), row("C", 1), row("D", 2)];
    expect(topGoldOrganizations(rows, 2).map((o) => o.organization)).toEqual(["A", "B", "C"]);
  });

  it("優勝の無い団体は入れない", () => {
    expect(topGoldOrganizations([row("A", 1), row("B", 2)], 5).map((o) => o.organization)).toEqual(["A"]);
  });
});

describe("topMedalOrganizations", () => {
  it("上位だけを返し、最後の団体と同じ成績で漏れた団体を数える", () => {
    const rows = [row("A", 1), row("B", 2), row("C", 3), row("D", 2), row("D", 3)];
    const { top, tied } = topMedalOrganizations(rows, 3);
    expect(top.map((o) => o.organization)).toEqual(["A", "D", "B"]);
    expect(tied).toBe(1);
  });

  it("団体が上限より少なければ漏れは無い", () => {
    expect(topMedalOrganizations([row("A", 1)], 8)).toEqual({
      top: [{ organization: "A", gold: 1, others: 0 }],
      tied: 0
    });
  });
});
