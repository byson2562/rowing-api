import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { normalizeRecord, type ResultRecord } from "./results-core";
import {
  athleteDisplayName,
  buildTopics,
  formatPost,
  justFinishedCategory,
  orgLabel,
  pickTopic,
  X_MAX_WEIGHTED_LENGTH,
  xWeightedLength,
  type PostedEntry,
  type ScheduledCompetitionLike,
  type Topic
} from "./x-topics";

let nextId = 1;

function row(partial: Partial<ResultRecord> & { year: number; event_name: string; organization: string }): ResultRecord {
  const time = partial.time_seconds ?? 400;
  return {
    id: nextId++,
    competition_name: `第${partial.year - 1973}回全日本大学選手権大会`,
    final_group: "Final A",
    crew_name: partial.organization,
    rank: 1,
    time_seconds: time,
    time_display: "",
    ...partial
  };
}

const INCARE = "全日本大学選手権";
const ALLJAPAN = "全日本選手権";
const allJapanName = (year: number) => `第${year - 1922}回全日本選手権大会`;

const FORMAT = { siteUrl: "https://example.test", hashtags: ["#ローイング"], minYear: 2009 };
const SCHEDULE: ScheduledCompetitionLike[] = [
  { name: "第53回全日本大学選手権大会", category: INCARE, start: "2026-08-26", end: "2026-08-30", guide: "university-championship-guide" },
  { name: "第104回全日本選手権大会", category: ALLJAPAN, start: "2026-06-04", end: "2026-06-07" }
];

// 2019〜2026 のインカレ男子エイト: 中大 2019、日大が 2020〜2023、早大が 2024、日大 2025、早大 2026。2021 は NTT(兼催の年)
function eightWinners(): ResultRecord[] {
  const winners: Array<[number, string]> = [
    [2019, "中央大学"],
    [2020, "日本大学"],
    [2021, "NTT東日本"],
    [2022, "日本大学"],
    [2023, "日本大学"],
    [2024, "早稲田大学"],
    [2025, "日本大学"],
    [2026, "早稲田大学"]
  ];
  return winners.flatMap(([year, org]) => [
    row({ year, event_name: "男子エイト", organization: org, time_seconds: 350 + (2026 - year) }),
    row({ year, event_name: "男子エイト", organization: "明治大学", rank: 2, time_seconds: 351 + (2026 - year) })
  ]);
}

function byKind(topics: Topic[], kind: Topic["kind"]): Topic[] {
  return topics.filter((t) => t.kind === kind);
}

describe("buildTopics: 優勝から遠ざかる年数", () => {
  it("学生団体だけを最後の優勝が新しい順に並べ、優勝回数の多い団体を文にする", () => {
    const rows = [
      ...eightWinners(),
      ...[2020, 2022, 2024, 2026].map((year) => row({ year, event_name: "男子エイト", organization: "中央大学", rank: 3 }))
    ];
    const topic = byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "years_since_win").find((t) =>
      t.key.includes("男子エイト")
    );
    expect(topic).toBeDefined();
    // 中央大は優勝していないので出ない。NTT は学生団体でないので出ない
    expect(topic!.lines).toEqual(["0年　早稲田大", "1年　日本大", "7年　中央大"]);
    expect(topic!.sentence).toBe("2019年以降の8大会のうち、日本大が4回。");
    expect(topic!.url).toBe("/articles/university-championship-guide");
    expect(topic!.timing).toBe("pre");
  });

  it("優勝団体が3つ未満の種目は出さない", () => {
    const rows = eightWinners().filter((r) => r.year !== 2019);
    expect(byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "years_since_win")).toHaveLength(0);
  });
});

describe("buildTopics: 連覇", () => {
  it("開催の無い年をまたいで数え、収録の最初から続くときはその旨を文にする", () => {
    const rows = [2018, 2019, 2022, 2023, 2024, 2025, 2026].map((year) =>
      row({ year, event_name: "女子舵手つきフォア", organization: "立命館大学" })
    );
    const topics = byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "streaks");
    expect(topics).toHaveLength(1);
    expect(topics[0].lines).toEqual(["7連覇　立命館大 女子舵手つきフォア(インカレ)"]);
    expect(topics[0].sentence).toBe("立命館大の女子舵手つきフォアは、収録のある2018年から負けなし。");
  });

  it("連覇の前の優勝団体がいれば、それを文にする", () => {
    const rows = [
      row({ year: 2022, event_name: "女子エイト", organization: "明治大学" }),
      ...[2023, 2024, 2025, 2026].map((year) => row({ year, event_name: "女子エイト", organization: "仙台大学" }))
    ];
    const topics = byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "streaks");
    expect(topics[0].sentence).toBe("仙台大の連覇が始まる前、2022年の優勝は明治大。");
  });

  it("3連覇未満は出さない", () => {
    const rows = [2025, 2026].map((year) => row({ year, event_name: "女子エイト", organization: "仙台大学" }));
    expect(byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "streaks")).toHaveLength(0);
  });
});

describe("buildTopics: 歴代順位と歴代5本", () => {
  const history = [2019, 2020, 2021, 2022, 2023].map((year, i) =>
    row({ year, event_name: "男子エイト", organization: "日本大学", time_seconds: 340 + i })
  );
  const thisYear = [
    row({ year: 2026, event_name: "男子エイト", organization: "トヨタ紡織", time_seconds: 342.5, competition_name: allJapanName(2026) }),
    row({ year: 2026, event_name: "男子エイト", organization: "早稲田大学", time_seconds: 360 }),
    row({ year: 2026, event_name: "男子エイト", organization: "日本大学", time_seconds: 350, competition_name: "第67回全日本新人選手権大会" })
  ];

  it("種目ごとに今年の優勝タイムの歴代順位を並べる", () => {
    const topics = byKind(buildTopics([...history, ...thisYear], "2026-11-23", { schedule: SCHEDULE }), "year_rank").filter((t) =>
      t.key.startsWith("year-rank-event:")
    );
    expect(topics).toHaveLength(1);
    expect(topics[0].lines).toEqual(["4位　5:42.50 トヨタ紡織(全日本)", "7位　5:50.00 日本大(新人)", "8位　6:00.00 早稲田大(インカレ)"]);
    expect(topics[0].sentence).toBe("男子エイトの歴代1位は2019年インカレの日本大、5分40秒00。");
  });

  it("歴代5本は5本そろわないと出さず、1位と5位の差を文にする", () => {
    const topics = byKind(buildTopics(history, "2026-11-23", { schedule: SCHEDULE }), "all_time_top5");
    expect(topics).toHaveLength(1);
    expect(topics[0].lines).toHaveLength(5);
    expect(topics[0].sentence).toBe("1位と5位の差は4秒00。");
    expect(byKind(buildTopics(history.slice(1), "2026-11-23", { schedule: SCHEDULE }), "all_time_top5")).toHaveLength(0);
  });
});

describe("buildTopics: 最小着差", () => {
  it("1位と2位の差が小さい順に並べ、タイム 0 の行は除く", () => {
    const rows: ResultRecord[] = [];
    [0.06, 0.5, 1.2, 0.3, 2.0].forEach((margin, i) => {
      const year = 2020 + i;
      rows.push(row({ year, event_name: "女子ダブルスカル", organization: "A大学", time_seconds: 400 }));
      rows.push(row({ year, event_name: "女子ダブルスカル", organization: "B大学", rank: 2, time_seconds: 400 + margin }));
    });
    rows.push(row({ year: 2026, event_name: "男子ペア", organization: "C大学", time_seconds: 400 }));
    rows.push(row({ year: 2026, event_name: "男子ペア", organization: "D大学", rank: 2, time_seconds: 0 }));
    const topics = byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "closest_margins");
    const overall = topics.find((t) => t.key === "margins:2026")!;
    expect(overall.lines[0]).toBe("0秒06　2020 インカレ 女子ダブルスカル A大／B大");
    expect(overall.lines.map((l) => l.slice(0, 4))).toEqual(["0秒06", "0秒30", "0秒50", "1秒20", "2秒00"]);
    expect(overall.sentence).toBe("差が1秒未満の決勝は3本。");
  });
});

describe("buildTopics: シングルスカルの優勝回数", () => {
  it("所属つきの名前をまとめて数え、最多の選手の初優勝と最新の優勝の年を文にする", () => {
    const rows: ResultRecord[] = [];
    const wins: Array<[number, string, string]> = [
      [2019, "大石 綾美", "A社"],
      [2020, "大石 綾美（A社）", "A社"],
      [2021, "米川 志保", "B社"],
      [2022, "米川 志保", "B社"],
      [2023, "福本 温子", "C社"],
      [2024, "福本 温子", "C社"],
      [2025, "大石 綾美", "A社"]
    ];
    wins.forEach(([year, crew, org]) => rows.push(row({ year, event_name: "女子シングルスカル", organization: org, crew_name: crew })));
    const topics = byKind(buildTopics(rows, "2026-11-23", { schedule: SCHEDULE }), "sculler_wins");
    expect(topics).toHaveLength(1);
    expect(topics[0].lines).toEqual(["3回　大石 綾美", "2回　福本 温子", "2回　米川 志保"]);
    expect(topics[0].sentence).toBe("大石 綾美の優勝は2019年から2025年まで。");
    expect(topics[0].url).toBe("/athletes/%E5%A4%A7%E7%9F%B3%20%E7%B6%BE%E7%BE%8E");
  });
});

describe("buildTopics: 団体別優勝数と前回大会の優勝クルー", () => {
  const events2025 = ["男子エイト", "男子フォア", "男子ペア", "女子エイト", "女子ペア", "女子ダブルスカル"];
  const rows2025 = events2025.map((event, i) => row({ year: 2025, event_name: event, organization: i % 2 === 0 ? "日本大学" : "早稲田大学" }));
  const rows2026 = events2025.map((event, i) => row({ year: 2026, event_name: event, organization: i < 2 ? "日本大学" : i < 4 ? "明治大学" : "立命館大学" }));

  it("男女を分けて優勝数を数える", () => {
    const topics = byKind(buildTopics([...rows2025, ...rows2026], "2026-11-23", { schedule: SCHEDULE }), "golds_by_gender");
    const men = topics.find((t) => t.key.endsWith(":男子"))!;
    expect(men.lines).toEqual(["2勝　日本大", "1勝　明治大"]);
    expect(men.sentence).toBe("男子3種目の優勝は2団体に分かれた。");
  });

  it("前回大会の優勝クルーは大会の7日前からだけ出し、連覇の数を文にする", () => {
    const rows = [...rows2025.map((r) => ({ ...r, year: 2024 })), ...rows2025];
    const before = buildTopics(rows, "2026-08-10", { schedule: SCHEDULE });
    expect(byKind(before, "prev_winners")).toHaveLength(0);
    const week = byKind(buildTopics(rows, "2026-08-20", { schedule: SCHEDULE }), "prev_winners");
    expect(week).toHaveLength(1);
    expect(week[0].timing).toBe("pre_only");
    expect(week[0].lines).toHaveLength(6);
    expect(week[0].sentence).toBe("このうち6種目は、その前の大会からの連覇。");
    expect(week[0].url).toBe("/results/2025/%E7%AC%AC52%E5%9B%9E%E5%85%A8%E6%97%A5%E6%9C%AC%E5%A4%A7%E5%AD%A6%E9%81%B8%E6%89%8B%E6%A8%A9%E5%A4%A7%E4%BC%9A");
  });
});

describe("formatPost と xWeightedLength", () => {
  const topic: Topic = {
    key: "k",
    kind: "streaks",
    timing: "any",
    category: null,
    title: "見出し",
    lines: ["1行目", "2行目", "3行目", "4行目"],
    sentence: "文。",
    url: "/records/%E7%94%B7",
    note: true,
    weight: 1
  };

  it("CJK は 2、URL は 23 で数える", () => {
    expect(xWeightedLength("abc")).toBe(3);
    expect(xWeightedLength("日本語")).toBe(6);
    expect(xWeightedLength("https://example.test/records/%E7%94%B7 x")).toBe(25);
  });

  it("型どおりに組み立て、注記とハッシュタグを付ける", () => {
    expect(formatPost(topic, FORMAT)).toBe(
      "見出し\n\n1行目\n2行目\n3行目\n4行目\n\n文。\n(収録は2009年以降)\nhttps://example.test/records/%E7%94%B7\n#ローイング"
    );
    expect(formatPost({ ...topic, note: false }, FORMAT)).not.toContain("収録は");
  });

  it("上限を超えたら並びを削り、minLines を下回るなら null", () => {
    const long = { ...topic, lines: Array.from({ length: 8 }, (_, i) => `${i}${"あ".repeat(16)}`) };
    const text = formatPost(long, FORMAT)!;
    expect(xWeightedLength(text)).toBeLessThanOrEqual(X_MAX_WEIGHTED_LENGTH);
    const kept = text.split("\n").filter((l) => /^\dあ/.test(l)).length;
    expect(kept).toBeGreaterThanOrEqual(3);
    expect(kept).toBeLessThan(8);
    expect(formatPost({ ...long, minLines: 8 }, FORMAT)).toBeNull();
  });
});

describe("pickTopic", () => {
  const make = (key: string, kind: Topic["kind"], timing: Topic["timing"], category: string | null): Topic => ({
    key,
    kind,
    timing,
    category,
    title: key,
    lines: ["a", "b", "c"],
    sentence: "",
    url: "/",
    note: false,
    weight: 1
  });
  const topics = [
    make("prev", "prev_winners", "pre_only", INCARE),
    make("since", "years_since_win", "pre", INCARE),
    make("rank", "year_rank", "post", INCARE),
    make("top5", "all_time_top5", "any", null),
    make("streak", "streaks", "any", null)
  ];
  const context = (today: string, hasResults = false) => ({ today, schedule: SCHEDULE, hasResults: () => hasResults });

  it("大会の前の週は前回の優勝クルーを先に出す", () => {
    expect(pickTopic(topics, [], context("2026-08-20"))?.key).toBe("prev");
    const posted: PostedEntry[] = [{ key: "prev", kind: "prev_winners", date: "2026-08-20" }];
    expect(pickTopic(topics, posted, context("2026-08-24"))?.key).toBe("since");
  });

  it("結果が入った週はその大会の post を出す", () => {
    expect(pickTopic(topics, [], context("2026-09-02", true))?.key).toBe("rank");
    // 結果が未収録なら「結果が入った週」にならない
    expect(justFinishedCategory(context("2026-09-02", false))).toBeNull();
    expect(justFinishedCategory(context("2026-09-02", true))).toBe(INCARE);
  });

  it("ふだんは pre_only を除き、直前と同じ種類と出した回数の多い種類を後ろに回す", () => {
    const posted: PostedEntry[] = [
      { key: "x1", kind: "all_time_top5", date: "2026-01-05" },
      { key: "x2", kind: "year_rank", date: "2026-01-12" },
      { key: "x3", kind: "all_time_top5", date: "2026-01-19" }
    ];
    const picked = pickTopic(topics, posted, context("2026-01-26"));
    expect(picked?.key).toBe("since");
    expect(pickTopic(topics, [], context("2026-01-26"))?.timing).not.toBe("pre_only");
  });

  it("1年以内に出した key は出さず、1年たてばまた出せる", () => {
    const only = [make("top5", "all_time_top5", "any", null)];
    expect(pickTopic(only, [{ key: "top5", kind: "all_time_top5", date: "2026-01-05" }], context("2026-06-01"))).toBeNull();
    expect(pickTopic(only, [{ key: "top5", kind: "all_time_top5", date: "2025-01-05" }], context("2026-06-01"))?.key).toBe("top5");
  });
});

describe("名前の整形", () => {
  it("所属つきの個人名から所属を落とす / 団体の表示名を作る", () => {
    expect(athleteDisplayName("浅井 奏音（トヨタ自動車RC）")).toBe("浅井 奏音");
    expect(athleteDisplayName("大石 綾美")).toBe("大石 綾美");
    expect(orgLabel("櫻間 達也（ＮＴＴ東日本Ａ）")).toBe("ＮＴＴ東日本Ａ");
    expect(orgLabel("日本大学")).toBe("日本大");
  });
});

describe("実データ", () => {
  const root = join(__dirname, "..", "data");
  const index = JSON.parse(readFileSync(join(root, "results", "index.json"), "utf8")) as { years: number[] };
  const rows = index.years.flatMap((year) =>
    (JSON.parse(readFileSync(join(root, "results", `${year}.json`), "utf8")) as ResultRecord[]).map(normalizeRecord)
  );
  const schedule = (JSON.parse(readFileSync(join(root, "schedule.json"), "utf8")) as { competitions: ScheduledCompetitionLike[] }).competitions;

  it("候補の key は重複せず、文面にできた候補はすべて上限に収まる", () => {
    const topics = buildTopics(rows, "2026-11-23", { schedule });
    expect(new Set(topics.map((t) => t.key)).size).toBe(topics.length);
    const rendered = topics.map((t) => formatPost(t, FORMAT)).filter((t): t is string => t !== null);
    expect(rendered.length).toBeGreaterThan(50);
    rendered.forEach((text) => expect(xWeightedLength(text)).toBeLessThanOrEqual(X_MAX_WEIGHTED_LENGTH));
    // 前回大会の優勝クルー(大会の前の週だけ。2026年の結果が入った後なので出ない)を除く7種類が候補になる
    const kinds = new Set(topics.map((t) => t.kind));
    expect(kinds.size).toBe(7);
    expect(kinds.has("prev_winners")).toBe(false);
  });
});
