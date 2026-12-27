import { describe, expect, it } from "vitest";

import { medalCounts, medalsByYear, organizationMedals, topGoldOrganizations, rankWinners } from "./medals";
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

describe("rankWinners", () => {
  it("上位だけを返し、最後の団体と同じ回数で漏れた団体を数える", () => {
    const rows = [row("A", 1), row("A", 1), row("B", 1), row("C", 1), row("D", 1), row("E", 2)];
    const { top, tied } = rankWinners(rows, 2);
    expect(top.map((o) => o.organization)).toEqual(["A", "B"]);
    expect(tied).toBe(2);
  });

  it("優勝の無い団体は入れない", () => {
    expect(rankWinners([row("A", 2)], 8)).toEqual({ top: [], tied: 0 });
  });
});
