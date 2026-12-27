// 大会の結果がそろったときに X に出す告知の文面を作る純粋関数。仕様は docs/x-results-posts.md。
// 数字と団体名はすべて収録データから取る(本文に手で書かない)。

import { competitionCategoryFor, formatTimeDisplay, type ResultRecord } from "./results-core";
import {
  competitionShortName,
  orgLabel,
  X_MAX_WEIGHTED_LENGTH,
  xWeightedLength,
  type ScheduledCompetitionLike
} from "./x-topics";

export type ResultsPost = {
  key: string;
  category: string;
  year: number;
  /** false は、前年にあった種目がまだそろっていないが、最終日の翌日になったので出すもの */
  complete: boolean;
  url: string;
  text: string;
  /** 並びに出した種目の優勝タイム。本番のページに載ったかを確かめるのに使う */
  times: string[];
};

export type ResultsPostOptions = {
  siteUrl: string;
  hashtags: string[];
};

const MIN_LINES = 3;
const DAYS_AFTER_END = 2;

// 並びに出す種目の優先順。男女が交互に並び、乗る人数の多い種目が先。
// ここに無い種目(軽量級・PR・年齢別・JO のオープン枠)は「ほかの種目」としてリンク先に任せる
const EVENT_PRIORITY = [
  "男子エイト",
  "女子エイト",
  "女子舵手つきクォドルプル",
  "男子舵手つきフォア",
  "女子舵手つきフォア",
  "男子フォア",
  "女子クォドルプル",
  "男子クォドルプル",
  "女子ダブルスカル",
  "男子ダブルスカル",
  "女子ペア",
  "男子ペア",
  "女子シングルスカル",
  "男子シングルスカル"
];

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function winnersByEvent(rows: ResultRecord[]): Map<string, ResultRecord[]> {
  const winners = new Map<string, ResultRecord[]>();
  rows.forEach((row) => {
    if (row.final_group !== "Final A" || row.rank !== 1 || !(row.time_seconds > 0)) return;
    winners.set(row.event_name, [...(winners.get(row.event_name) ?? []), row]);
  });
  return winners;
}

/** 告知の対象にする大会(最終日から2日後まで)。該当なしは null */
export function finishedCompetition(schedule: ScheduledCompetitionLike[], today: string): ScheduledCompetitionLike | null {
  return schedule.find((c) => c.end <= today && today <= addDays(c.end, DAYS_AFTER_END)) ?? null;
}

/**
 * 告知を1本作る。まだ出せないときは null。
 * - 前年の同じ大会の Final A の種目がすべてそろったら、最終日のうちに出す
 * - 種目の入れ替わりでそろわない年は、最終日の翌日以降に、入っている種目の優勝がすべて決まっていれば出す
 */
export function buildResultsPost(
  rows: ResultRecord[],
  competition: ScheduledCompetitionLike,
  today: string,
  options: ResultsPostOptions
): ResultsPost | null {
  const year = Number(competition.end.slice(0, 4));
  const categoryRows = rows.filter((row) => competitionCategoryFor(row.competition_name) === competition.category);
  const current = categoryRows.filter((row) => row.year === year);
  if (current.length === 0 || today < competition.end) return null;

  const winners = winnersByEvent(current);
  const prevYear = Math.max(...categoryRows.filter((row) => row.year < year).map((row) => row.year));
  const expected = [...winnersByEvent(categoryRows.filter((row) => row.year === prevYear)).keys()];
  const complete = expected.length > 0 && expected.every((event) => winners.has(event));
  const settled = new Set(current.map((row) => row.event_name)).size === winners.size;
  if (!complete && !(today > competition.end && settled)) return null;

  const events = EVENT_PRIORITY.filter((event) => winners.has(event));
  const url = `${options.siteUrl}/results/${year}/${encodeURIComponent(current[0].competition_name)}`;
  const lineOf = (event: string) =>
    `${event}　${[...new Set(winners.get(event)!.map((row) => orgLabel(row.organization)))].join("・")}`;

  // 上限に収まるところまで、優先順の後ろから削る
  for (let count = events.length; count >= MIN_LINES; count -= 1) {
    const listed = events.slice(0, count);
    const text = [
      `${competitionShortName(competition.category)}${year}の優勝クルー`,
      "",
      ...listed.map(lineOf),
      "",
      count < winners.size ? "ほかの種目とタイム" : "タイムと2位以下の結果",
      url,
      options.hashtags.join(" ")
    ].join("\n");
    if (xWeightedLength(text) > X_MAX_WEIGHTED_LENGTH) continue;
    return {
      key: `results:${competition.category}:${year}`,
      category: competition.category,
      year,
      complete,
      url,
      text,
      times: listed.map((event) => formatTimeDisplay(winners.get(event)![0].time_seconds))
    };
  }
  return null;
}
