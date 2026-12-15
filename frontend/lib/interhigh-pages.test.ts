// インターハイ(1000m)を全日本級の大会(2000m)と並べて出すときの決まり(docs/interhigh-spec.md §2-2・§4)
import { describe, expect, it } from "vitest";

import {
  allResults,
  bestResult,
  compareRaceOrder,
  competitionsByRecency,
  computeStats,
  distanceNote,
  filterResults,
  getDatasetSummary,
  isStandardDistance,
  type ResultRecord
} from "./results-data";

const INTERHIGH = "第73回全日本高等学校選手権競漕大会";
const UNIVERSITY = "第52回全日本大学ローイング選手権大会";
const ALL_JAPAN = "第103回全日本ローイング選手権大会";
const FRESHMAN = "第66回全日本新人ローイング選手権大会";

function row(id: number, competition_name: string, time_seconds: number, extra: Partial<ResultRecord> = {}): ResultRecord {
  return {
    id,
    year: 2025,
    competition_name,
    event_name: "女子シングルスカル",
    final_group: "Final A",
    crew_name: "山田 花子",
    organization: "甲高校",
    rank: 1,
    time_seconds,
    time_display: "",
    ...(competition_name === INTERHIGH ? { distance_m: 1000 } : {}),
    ...extra
  };
}

describe("距離の違うタイム", () => {
  it("2000m の記録があれば、それより速い 1000m を自己ベストにしない", () => {
    const rows = [row(1_025_001, INTERHIGH, 235), row(1, FRESHMAN, 500), row(2, FRESHMAN, 490)];
    expect(bestResult(rows)?.id).toBe(2);
    expect(bestResult(rows.slice(0, 1))?.id).toBe(1_025_001);
    expect(bestResult([])).toBeUndefined();
  });

  it("1000m のタイムにだけ距離を添える", () => {
    expect(distanceNote(row(1, INTERHIGH, 235))).toBe("（1000m）");
    expect(distanceNote(row(1, FRESHMAN, 500))).toBe("");
  });

  it("優勝タイムの推移で平均しない。1000m だけに絞ったときは 1000m で出す", () => {
    const rows = [row(1_025_001, INTERHIGH, 235), row(1, FRESHMAN, 500)];
    expect(computeStats(rows, "winner_time_trend")).toEqual([{ label: "2025", value: 500 }]);
    expect(computeStats(rows.slice(0, 1), "winner_time_trend")).toEqual([{ label: "2025", value: 235 }]);
  });

  it("タイムの範囲で絞るときは 2000m だけを見る", () => {
    const rows = [row(1_025_001, INTERHIGH, 235), row(1, FRESHMAN, 450)];
    expect(filterResults(rows, { time_to: "460" }).map((r) => r.id)).toEqual([1]);
  });

  it("既定の読み込みに 1000m が混ざらない", async () => {
    expect((await allResults()).every(isStandardDistance)).toBe(true);
    const all = await allResults(undefined, { includeShortCourse: true });
    expect(all.some((r) => !isStandardDistance(r))).toBe(true);
    expect(all).toHaveLength(getDatasetSummary().totalCount);
  });
});

describe("大会の順番", () => {
  it("インターハイは大学選手権のすぐ前(新しい順では後ろ)", () => {
    const rows = [row(100, ALL_JAPAN, 1), row(200, UNIVERSITY, 1), row(300, FRESHMAN, 1), row(1_025_001, INTERHIGH, 1)];
    expect(competitionsByRecency(rows)).toEqual([FRESHMAN, UNIVERSITY, INTERHIGH, ALL_JAPAN]);
  });

  it("大学選手権がまだ無ければ先頭", () => {
    expect(competitionsByRecency([row(100, ALL_JAPAN, 1), row(1_025_001, INTERHIGH, 1)])).toEqual([INTERHIGH, ALL_JAPAN]);
  });

  it("選手のレースは 全日本 → インターハイ → 新人 の順", () => {
    const rows = [row(1_025_001, INTERHIGH, 1), row(300, FRESHMAN, 1), row(100, ALL_JAPAN, 1)];
    expect([...rows].sort(compareRaceOrder).map((r) => r.id)).toEqual([100, 1_025_001, 300]);
  });
});
