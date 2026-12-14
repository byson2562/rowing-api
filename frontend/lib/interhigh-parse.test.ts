import { describe, expect, it } from "vitest";

import { parseInterhighFinals, splitCrew } from "./interhigh-parse";

// 記録報告書の「競漕成績一覧表」と同じ並び(選手名・学校名・タイムは架空)
const SAMPLE = `
日付： 2026年8月10日           競漕成績一覧表
№・時間 着順          ク   ル   ー   名   バウ№ フィニッシュ 500m       備   考
  117     ①   愛媛県  甲高校            3 3:42.29 1:49.10           晴れ
  9:04     ②   東京都  乙高校             4 3:44.75 1:50.28           北西
女子４ｘ＋
           ③   岐阜県  丙高校             6 3:45.28 1:53.21       1.40 m/s
 準決勝
  １組       4   鳥取県  丁高校            5 3:47.94 1:53.74
上がり:3      5   三重県  戊高校            2 3:50.70 1:55.52
           6   兵庫県  己高校             1 3:51.09 1:56.84
  121    1   熊本県  山田 花子（甲高校）      3 3:50.34 1:51.75           小雨
 13:10   2   福井県  鈴木 一（乙高校）      4 3:54.67 1:54.95         北北東
女子１ｘ
         3   和歌山県 佐藤 二三（丙高校）   5 3:56.24 1:57.90       1.70 m/s
  決勝
         4   岡山県  高橋 四郎（丁高校）   1 3:57.03 1:58.50
         5   三重県  田中 五月（戊高校）     2 3:58.26 1:59.04
         6   愛知県  伊藤 六花（己高校）    6 4:07.47 2:00.64
  125      1   福井県   甲高校              4 3:28.78 1:44.57           晴れ
 12:20     2   愛媛県   乙高校             3 3:30.26 1:42.97           北西
女子４ｘ＋
           3   熊本県   丙高校        2 3:32.15 1:44.82       0.40 m/s
  決勝
           4   東京都   丁高校              5 3:35.23 1:45.78
           5   静岡県   戊高校            1 3:37.24 1:47.43
           6   岐阜県   己高校              6 3:41.74 1:48.22
`;

describe("parseInterhighFinals", () => {
  const rows = parseInterhighFinals(SAMPLE);

  it("決勝だけを読む(準決勝は捨てる)", () => {
    expect(rows).toHaveLength(12);
    expect(new Set(rows.map((row) => row.event_name))).toEqual(new Set(["女子シングルスカル", "女子舵手つきクォドルプル"]));
  });

  it("シングルスカルは選手と学校を分け、クルー種目は学校名", () => {
    expect(rows[0]).toEqual({
      event_name: "女子シングルスカル",
      rank: 1,
      prefecture: "熊本県",
      crew_name: "山田 花子",
      organization: "甲高校",
      time_seconds: 230.34
    });
    expect(rows[2].prefecture).toBe("和歌山県");
    const quad = rows.find((row) => row.event_name === "女子舵手つきクォドルプル" && row.rank === 3);
    expect(quad).toMatchObject({ crew_name: "丙高校", organization: "丙高校", time_seconds: 212.15 });
  });

  it("決勝の着順が欠けていたら止める", () => {
    const broken = SAMPLE.replace(/^\s+6\s+岐阜県\s+己高校\s+6 3:41.74.*$/m, "");
    expect(() => parseInterhighFinals(broken)).toThrow(/1〜6 でない/);
  });
});

describe("splitCrew", () => {
  it("全角・半角のかっこと空白をそろえる", () => {
    expect(splitCrew("寺田　智香（菊池高校）")).toEqual({ crew_name: "寺田 智香", organization: "菊池高校" });
    expect(splitCrew("寺田 智香(菊池高校)")).toEqual({ crew_name: "寺田 智香", organization: "菊池高校" });
    expect(splitCrew("熊本学園大学付属高校")).toEqual({ crew_name: "熊本学園大学付属高校", organization: "熊本学園大学付属高校" });
  });
});
