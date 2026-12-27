import { describe, expect, it } from "vitest";

import type { ResultRecord } from "./results-core";
import { buildResultsPost, finishedCompetition } from "./x-results";
import { X_MAX_WEIGHTED_LENGTH, xWeightedLength, type ScheduledCompetitionLike } from "./x-topics";

let nextId = 1;
function row(year: number, event_name: string, organization: string, extra: Partial<ResultRecord> = {}): ResultRecord {
  return {
    id: nextId++,
    year,
    competition_name: `第${year - 1959}回全日本新人ローイング選手権大会`,
    event_name,
    final_group: "Final A",
    crew_name: organization,
    organization,
    rank: 1,
    time_seconds: 360,
    time_display: "",
    ...extra
  };
}

const SHINJIN: ScheduledCompetitionLike = {
  name: "第67回全日本新人ローイング選手権大会",
  category: "全日本新人選手権",
  start: "2026-10-23",
  end: "2026-10-25"
};
const OPTIONS = { siteUrl: "https://example.test", hashtags: ["#ローイング"] };
const EVENTS = ["男子エイト", "女子ダブルスカル", "男子シングルスカル"];
const year = (y: number, events = EVENTS) => events.map((event) => row(y, event, "日本大学"));

describe("finishedCompetition", () => {
  it("最終日から2日後までだけ返す", () => {
    const at = (today: string) => finishedCompetition([SHINJIN], today)?.name ?? null;
    expect(at("2026-10-24")).toBeNull();
    expect(at("2026-10-25")).toBe(SHINJIN.name);
    expect(at("2026-10-27")).toBe(SHINJIN.name);
    expect(at("2026-10-28")).toBeNull();
  });
});

describe("buildResultsPost", () => {
  it("前年の種目がそろったら、最終日のうちに出す", () => {
    const post = buildResultsPost([...year(2025), ...year(2026)], SHINJIN, "2026-10-25", OPTIONS)!;
    expect(post.complete).toBe(true);
    expect(post.key).toBe("results:全日本新人選手権:2026");
    expect(post.text).toBe(
      [
        "全日本新人選手権2026の優勝クルー",
        "",
        "男子エイト　日本大",
        "女子ダブルスカル　日本大",
        "男子シングルスカル　日本大",
        "",
        "タイムと2位以下の結果",
        `https://example.test/results/2026/${encodeURIComponent(SHINJIN.name)}`,
        "#ローイング"
      ].join("\n")
    );
    expect(post.times).toHaveLength(3);
  });

  it("大会の途中では、種目がそろっていても出さない", () => {
    expect(buildResultsPost([...year(2025), ...year(2026)], SHINJIN, "2026-10-24", OPTIONS)).toBeNull();
  });

  it("前年にあった種目が足りないときは、翌日まで待つ", () => {
    const rows = [...year(2025, [...EVENTS, "女子エイト"]), ...year(2026)];
    expect(buildResultsPost(rows, SHINJIN, "2026-10-25", OPTIONS)).toBeNull();
    expect(buildResultsPost(rows, SHINJIN, "2026-10-26", OPTIONS)?.complete).toBe(false);
  });

  it("優勝が決まっていない種目が残っていれば、翌日以降も出さない", () => {
    const rows = [...year(2025, [...EVENTS, "女子エイト"]), ...year(2026), row(2026, "女子エイト", "立教大学", { final_group: "Final B" })];
    expect(buildResultsPost(rows, SHINJIN, "2026-10-26", OPTIONS)).toBeNull();
  });

  it("その年の結果が無いときは出さない", () => {
    expect(buildResultsPost(year(2025), SHINJIN, "2026-10-26", OPTIONS)).toBeNull();
  });

  it("同着の優勝は並べて書く", () => {
    const rows = [...year(2025), ...year(2026), row(2026, "男子エイト", "早稲田大学")];
    expect(buildResultsPost(rows, SHINJIN, "2026-10-25", OPTIONS)!.text).toContain("男子エイト　日本大・早稲田大");
  });

  it("上限に収まらない分は、乗る人数の少ない種目から削る", () => {
    const many = ["男子エイト", "女子エイト", "男子フォア", "女子クォドルプル", "男子クォドルプル", "女子ダブルスカル", "男子ダブルスカル", "女子ペア", "男子ペア", "男子シングルスカル"];
    const rows = [2025, 2026].flatMap((y) => many.map((event) => row(y, event, "とても長い名前のローイングクラブ")));
    const post = buildResultsPost(rows, SHINJIN, "2026-10-25", OPTIONS)!;
    expect(xWeightedLength(post.text)).toBeLessThanOrEqual(X_MAX_WEIGHTED_LENGTH);
    expect(post.text).toContain("男子エイト");
    expect(post.text).not.toContain("男子シングルスカル");
    expect(post.text).toContain("ほかの種目とタイム");
  });
});
