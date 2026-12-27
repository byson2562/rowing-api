import { describe, expect, it } from "vitest";

import {
  buildSeasonRows,
  formatDateRange,
  hasRecordedResults,
  listDomesticSchedule,
  listInternationalSchedule,
  pickFeaturedCompetition,
  pickLatestFinished,
  seasonInfo,
  todayInTokyo,
  type ScheduledCompetition,
  type SeasonEvent
} from "./schedule";

const freshman: ScheduledCompetition = {
  name: "第67回全日本新人ローイング選手権大会",
  category: "全日本新人選手権",
  start: "2026-10-23",
  end: "2026-10-25",
  venue: "戸田",
  url: "https://example.invalid/"
};
const univ: ScheduledCompetition = {
  name: "第53回全日本大学ローイング選手権大会",
  category: "全日本大学選手権",
  start: "2026-08-26",
  end: "2026-08-30",
  venue: "戸田",
  url: "https://example.invalid/"
};
const all = [freshman, univ];
const none = () => false;
const allRecorded = () => true;

describe("pickFeaturedCompetition", () => {
  it("開始前は90日以内の次の大会を upcoming で返す", () => {
    const picked = pickFeaturedCompetition(all, "2026-10-21", allRecorded);
    expect(picked).toMatchObject({ status: "upcoming", competition: freshman, daysUntil: 2 });
  });

  it("開催期間中は ongoing(初日と最終日を含む)", () => {
    expect(pickFeaturedCompetition(all, "2026-10-23", allRecorded)?.status).toBe("ongoing");
    expect(pickFeaturedCompetition(all, "2026-10-25", allRecorded)?.status).toBe("ongoing");
  });

  it("終了後、収録前は awaiting_results。収録後は次の大会へ", () => {
    expect(pickFeaturedCompetition(all, "2026-10-26", none)).toMatchObject({ status: "awaiting_results", competition: freshman });
    expect(pickFeaturedCompetition(all, "2026-10-26", allRecorded)).toBeNull();
  });

  it("結果待ちが複数あれば最後に終わった大会を出す", () => {
    const picked = pickFeaturedCompetition(all, "2026-11-01", none);
    expect(picked?.competition).toBe(freshman);
  });

  it("次の大会が90日より先なら何も出さない", () => {
    expect(pickFeaturedCompetition(all, "2026-05-01", allRecorded)).toBeNull();
    expect(pickFeaturedCompetition(all, "2026-05-28", allRecorded)?.status).toBe("upcoming");
  });
});

describe("hasRecordedResults", () => {
  it("収録済みの大会は true、まだ結果の無い年の大会は false", async () => {
    expect(await hasRecordedResults(freshman)).toBe(true);
    expect(await hasRecordedResults({ ...freshman, start: "2099-10-23", end: "2099-10-25" })).toBe(false);
  });
});

describe("pickLatestFinished", () => {
  it("終わった大会のうち、最後に終わった収録済みの1件を返す", () => {
    expect(pickLatestFinished(all, "2026-11-01", allRecorded)).toBe(freshman);
    expect(pickLatestFinished(all, "2026-09-01", allRecorded)).toBe(univ);
  });

  it("開催中・未収録の大会は飛ばす", () => {
    expect(pickLatestFinished(all, "2026-10-24", allRecorded)).toBe(univ);
    expect(pickLatestFinished(all, "2026-11-01", (c) => c !== freshman)).toBe(univ);
  });

  it("終わった大会が無ければ null", () => {
    expect(pickLatestFinished(all, "2026-08-01", allRecorded)).toBeNull();
  });
});

describe("formatDateRange", () => {
  it("同じ月は2つ目の月を省き、曜日を付ける", () => {
    expect(formatDateRange("2026-10-23", "2026-10-25")).toBe("10月23日(金)〜25日(日)");
  });
  it("月をまたぐときは両方に月を付ける", () => {
    expect(formatDateRange("2026-08-30", "2026-09-01")).toBe("8月30日(日)〜9月1日(火)");
  });
  it("1日だけの大会は範囲にしない", () => {
    expect(formatDateRange("2026-11-01", "2026-11-01")).toBe("11月1日(日)");
  });
});

describe("buildSeasonRows", () => {
  const interhigh: SeasonEvent = { name: "インターハイ", start: "2026-08-10", end: "2026-08-13", area: "滋賀県大津市" };
  const intercollege: SeasonEvent = {
    name: "インカレ",
    start: "2026-08-26",
    end: "2026-08-30",
    area: "埼玉県戸田市",
    category: "全日本大学選手権"
  };
  const japanOpen: SeasonEvent = {
    name: "ジャパンオープン",
    start: "2026-08-29",
    end: "2026-08-30",
    area: "埼玉県戸田市",
    category: "全日本大学選手権"
  };
  const oxford: SeasonEvent = { ...intercollege, name: "オックスフォード盾" };

  it("開始日順に並べ、同じ日程は渡した順を保つ", () => {
    const rows = buildSeasonRows([japanOpen, intercollege, oxford, interhigh], () => null);
    expect(rows.map((r) => r.name)).toEqual(["インターハイ", "インカレ", "オックスフォード盾", "ジャパンオープン"]);
  });

  it("category のある大会にだけ結果ページを引く。収録対象外は null", () => {
    const rows = buildSeasonRows([interhigh, intercollege], (event) => `/results/2026/${event.name}`);
    expect(rows.find((r) => r.name === "インターハイ")?.resultsHref).toBeNull();
    expect(rows.find((r) => r.name === "インカレ")?.resultsHref).toBe("/results/2026/インカレ");
  });

  it("収録前(結果ページが引けない)は null のまま", () => {
    expect(buildSeasonRows([intercollege], () => null)[0].resultsHref).toBeNull();
  });
});

describe("年度の日程データ(data/schedule.json)", () => {
  it("国内大会は開催日順で、日付は年度内(翌年3月まで)・開始≦終了", async () => {
    const { season } = seasonInfo();
    const rows = await listDomesticSchedule();
    expect(rows.length).toBeGreaterThan(0);
    rows.forEach((row) => {
      expect(row.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(row.start <= row.end).toBe(true);
      expect(row.start >= `${season}-01-01` && row.start <= `${season + 1}-03-31`).toBe(true);
    });
    expect(rows.map((r) => r.start)).toEqual([...rows.map((r) => r.start)].sort());
  });

  it("収録している大会は結果ページへ(開催前は null)、併催の大会も同じページへ送る", async () => {
    const rows = await listDomesticSchedule();
    const intercollege = rows.find((r) => r.category === "全日本大学選手権" && r.guide);
    const joint = rows.filter((r) => r.category === "全日本大学選手権" && !r.guide);
    const recorded = intercollege ? await hasRecordedResults(intercollege as unknown as ScheduledCompetition) : false;
    if (recorded) expect(intercollege?.resultsHref).toMatch(/^\/results\/\d{4}\//);
    else expect(intercollege?.resultsHref ?? null).toBeNull();
    joint.forEach((row) => expect(row.resultsHref).toBe(intercollege?.resultsHref));
    rows.filter((r) => !r.category).forEach((row) => expect(row.resultsHref).toBeNull());
  });

  it("国際大会は開催日順で、結果ページを持たない", () => {
    const rows = listInternationalSchedule();
    expect(rows.map((r) => r.start)).toEqual([...rows.map((r) => r.start)].sort());
    rows.forEach((row) => expect(row.resultsHref).toBeNull());
  });
});

describe("todayInTokyo", () => {
  it("UTC の深夜でも JST の日付を返す", () => {
    expect(todayInTokyo(new Date("2026-10-22T16:00:00Z"))).toBe("2026-10-23");
  });
});
