// X に週1本出す「データの話題」の候補を作り、1本選び、文面にする純粋関数。
// 仕様は docs/x-data-posts.md。データの読み込みと投稿は scripts/x-topics.ts と scripts/x-post.mjs が担う。
//
// 話題は「見出し / 数字つきの並び / 事実の1文 / 収録範囲の注記 / リンク / ハッシュタグ」の型にそろえる。
// 数字はすべてここで集計する(本文に手で数字を書かない)。

import { formatMargin, formatRaceTime, shortOrgName } from "./race-format";
import {
  COMPETITION_CATEGORY_RULES,
  competitionCategoryFor,
  formatTimeDisplay,
  isAthleteRecord,
  isRecordEvent,
  isStudentOrganization,
  organizationSlug,
  type ResultRecord
} from "./results-core";

export type TopicKind =
  | "years_since_win"
  | "streaks"
  | "year_rank"
  | "all_time_top5"
  | "closest_margins"
  | "sculler_wins"
  | "golds_by_gender"
  | "prev_winners";

// pre: 大会の前の週に優先。post: 結果が入った週に優先。any: 通年。pre_only: 大会の前の週にしか出さない
export type TopicTiming = "pre" | "post" | "any" | "pre_only";

export type Topic = {
  key: string;
  kind: TopicKind;
  timing: TopicTiming;
  category: string | null; // COMPETITION_CATEGORY_RULES の label
  title: string;
  lines: string[];
  sentence: string;
  url: string; // サイト内のパス(先頭 /)
  /** 文の内容がこの本数を前提にしているとき(歴代5本など)、ここまでしか削らない */
  minLines?: number;
  /** 収録範囲の注記を付けるか(「最後に優勝してから」のように収録範囲に左右される話題だけ true) */
  note: boolean;
  /** 同じ種類の中での優先度(大きいほど先。歴代の本数や大会の数など、題材の厚み) */
  weight: number;
};

export type ScheduledCompetitionLike = {
  name: string;
  category: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  guide?: string;
};

export type PostedEntry = { key: string; kind: TopicKind; date: string; url?: string };

export type BuildOptions = {
  schedule: ScheduledCompetitionLike[];
};

export type FormatOptions = {
  siteUrl: string;
  hashtags: string[];
  minYear: number;
};

const MAX_LINES = 8;
const MIN_LINES = 3;
const MIN_STREAK = 3;
const PRE_WINDOW_DAYS = 7;
const POST_WINDOW_DAYS = 10;
const REPOST_AFTER_DAYS = 365;
// X の重みづけ(CJK と全角は 2、URL は 23)での上限
export const X_MAX_WEIGHTED_LENGTH = 280;
export const DATA_NOTE = "(収録は2009年以降)";

const COMPETITION_SHORT: Record<string, string> = {
  全日本大学選手権: "インカレ",
  全日本選手権: "全日本選手権",
  全日本軽量級選手権: "全日本軽量級選手権",
  全日本新人選手権: "全日本新人選手権",
  全日本社会人選手権: "全日本社会人選手権"
};

export function competitionShortName(category: string): string {
  return COMPETITION_SHORT[category] ?? category;
}

// 並びの中のカッコ書きに使う短い呼び方(字数を抑える)
const COMPETITION_TAG: Record<string, string> = {
  全日本大学選手権: "インカレ",
  全日本選手権: "全日本",
  全日本軽量級選手権: "軽量級",
  全日本新人選手権: "新人",
  全日本社会人選手権: "社会人"
};

export function competitionTag(category: string): string {
  return COMPETITION_TAG[category] ?? category;
}

// 大学・新人の団体の話題は学生団体に絞る(2021年は全日本選手権と兼催で、大会名の判定では大学になる)
const STUDENT_ONLY_CATEGORIES = new Set(["全日本大学選手権", "全日本新人選手権"]);

function isWinner(row: ResultRecord): boolean {
  return row.final_group === "Final A" && row.rank === 1 && row.time_seconds > 0;
}

function isOpenEvent(row: ResultRecord): boolean {
  return /^JO/.test(row.event_name);
}

// 社会人のシングルスカルは organization に「櫻間 達也（ＮＴＴ東日本Ａ）」と個人名が入っていることがある。
// 並びに出すときはカッコ内の所属だけにする
export function orgLabel(organization: string): string {
  const inside = organization.match(/[（(]([^（）()]+)[）)]\s*$/);
  return shortOrgName(inside ? inside[1] : organization);
}

function genderOf(eventName: string): "男子" | "女子" | null {
  if (eventName.includes("男子")) return "男子";
  if (eventName.includes("女子")) return "女子";
  return null;
}

function encodePath(...segments: string[]): string {
  return "/" + segments.map((s) => encodeURIComponent(s)).join("/");
}

function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

type Grouped = Map<string, ResultRecord[]>;

function groupBy(rows: ResultRecord[], keyOf: (row: ResultRecord) => string): Grouped {
  const map: Grouped = new Map();
  rows.forEach((row) => {
    const key = keyOf(row);
    const list = map.get(key) ?? [];
    list.push(row);
    map.set(key, list);
  });
  return map;
}

type Dataset = {
  rows: ResultRecord[];
  byCategory: Grouped;
  maxYear: number;
  // いまも開かれている大会(最新年か前年に結果がある)
  activeCategories: string[];
  latestYearOf: Map<string, number>;
};

function prepare(rows: ResultRecord[]): Dataset {
  const withCategory = rows.filter((row) => competitionCategoryFor(row.competition_name) !== null && !isOpenEvent(row));
  const byCategory = groupBy(withCategory, (row) => competitionCategoryFor(row.competition_name) as string);
  const maxYear = Math.max(...rows.map((row) => row.year));
  const latestYearOf = new Map<string, number>();
  byCategory.forEach((list, category) => latestYearOf.set(category, Math.max(...list.map((row) => row.year))));
  const activeCategories = COMPETITION_CATEGORY_RULES.map((rule) => rule.label).filter(
    (label) => (latestYearOf.get(label) ?? 0) >= maxYear - 1
  );
  return { rows: withCategory, byCategory, maxYear, activeCategories, latestYearOf };
}

function competitionNameOf(rows: ResultRecord[], category: string, year: number): string | null {
  const row = rows.find((r) => r.year === year && competitionCategoryFor(r.competition_name) === category);
  return row ? row.competition_name : null;
}

function resultsPath(rows: ResultRecord[], category: string, year: number): string {
  const name = competitionNameOf(rows, category, year);
  return name ? encodePath("results", String(year), name) : "/results";
}

function guidePath(schedule: ScheduledCompetitionLike[], category: string): string | null {
  const entry = schedule.find((c) => c.category === category && c.guide);
  return entry?.guide ? `/articles/${entry.guide}` : null;
}

function winnersByYear(rows: ResultRecord[]): Map<number, ResultRecord> {
  const map = new Map<number, ResultRecord>();
  rows.filter(isWinner).forEach((row) => {
    if (!map.has(row.year)) map.set(row.year, row);
  });
  return map;
}

// 1. 優勝から遠ざかる年数(大会×種目)
function yearsSinceWinTopics(data: Dataset, options: BuildOptions): Topic[] {
  const topics: Topic[] = [];
  data.activeCategories.forEach((category) => {
    const categoryRows = data.byCategory.get(category) ?? [];
    const latestYear = data.latestYearOf.get(category) ?? data.maxYear;
    const studentOnly = STUDENT_ONLY_CATEGORIES.has(category);
    const byEvent = groupBy(categoryRows, (row) => row.event_name);
    byEvent.forEach((eventRows, event) => {
      if (!eventRows.some((row) => row.year === latestYear)) return; // 今は行われていない種目
      const winners = Array.from(winnersByYear(eventRows).values()).filter(
        (row) => !studentOnly || isStudentOrganization(row.organization)
      );
      const lastWin = new Map<string, number>();
      const winCount = new Map<string, number>();
      winners.forEach((row) => {
        lastWin.set(row.organization, Math.max(lastWin.get(row.organization) ?? 0, row.year));
        winCount.set(row.organization, (winCount.get(row.organization) ?? 0) + 1);
      });
      if (lastWin.size < MIN_LINES) return;
      const ordered = Array.from(lastWin.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja"));
      const lines = ordered.slice(0, MAX_LINES).map(([org, year]) => `${latestYear - year}年　${orgLabel(org)}`);
      const [topOrg, topWins] = Array.from(winCount.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ja"))[0];
      const years = new Set(eventRows.map((row) => row.year));
      const firstYear = Math.min(...years);
      topics.push({
        key: `years-since-win:${category}:${event}:${latestYear}`,
        kind: "years_since_win",
        timing: "pre",
        category,
        title: `${competitionShortName(category)}${event}、最後に優勝してからの年数`,
        lines,
        sentence: `${firstYear}年以降の${years.size}大会のうち、${orgLabel(topOrg)}が${topWins}回。`,
        url: guidePath(options.schedule, category) ?? resultsPath(data.rows, category, latestYear),
        note: true,
        weight: years.size * 10 + lastWin.size
      });
    });
  });
  return topics;
}

type Streak = { category: string; event: string; organization: string; length: number; since: number; sinceStart: boolean; before: ResultRecord | null };

function currentStreaks(data: Dataset): Streak[] {
  const streaks: Streak[] = [];
  data.activeCategories.forEach((category) => {
    const latestYear = data.latestYearOf.get(category) ?? data.maxYear;
    const byEvent = groupBy(data.byCategory.get(category) ?? [], (row) => row.event_name);
    byEvent.forEach((eventRows, event) => {
      const winners = winnersByYear(eventRows);
      const years = Array.from(winners.keys()).sort((a, b) => b - a);
      if (years.length === 0 || years[0] !== latestYear) return;
      const organization = winners.get(latestYear)!.organization;
      let length = 0;
      let since = latestYear;
      // 開催の無い年はまたいで数える(年の並びで見る)
      for (const year of years) {
        if (winners.get(year)!.organization !== organization) break;
        length += 1;
        since = year;
      }
      const before = years.length > length ? winners.get(years[length])! : null;
      streaks.push({ category, event, organization, length, since, sinceStart: before === null, before });
    });
  });
  return streaks.sort((a, b) => b.length - a.length || a.event.localeCompare(b.event, "ja"));
}

function streakLine(streak: Streak): string {
  return `${streak.length}連覇　${orgLabel(streak.organization)} ${streak.event}(${competitionTag(streak.category)})`;
}

function streakSentence(top: Streak): string {
  const org = orgLabel(top.organization);
  if (top.sinceStart) return `${org}の${top.event}は、収録のある${top.since}年から負けなし。`;
  return `${org}の連覇が始まる前、${top.before!.year}年の優勝は${orgLabel(top.before!.organization)}。`;
}

// 2. いま続いている連覇(全体と、大会ごと)
function streakTopics(data: Dataset): Topic[] {
  const all = currentStreaks(data).filter((s) => s.length >= MIN_STREAK);
  const topics: Topic[] = [];
  if (all.length >= 1) {
    topics.push({
      key: `streaks:${data.maxYear}`,
      kind: "streaks",
      timing: "any",
      category: null,
      title: "いま続いている連覇",
      lines: all.slice(0, MAX_LINES).map(streakLine),
      sentence: streakSentence(all[0]),
      url: encodePath("organizations", organizationSlug(all[0].organization)),
      note: true,
      weight: all[0].length
    });
  }
  data.activeCategories.forEach((category) => {
    const own = all.filter((s) => s.category === category);
    if (own.length < 2) return;
    topics.push({
      key: `streaks:${category}:${data.latestYearOf.get(category)}`,
      kind: "streaks",
      timing: "pre",
      category,
      title: `${competitionShortName(category)}で続いている連覇`,
      lines: own.slice(0, MAX_LINES).map((s) => `${s.length}連覇　${orgLabel(s.organization)} ${s.event}`),
      sentence: streakSentence(own[0]),
      url: encodePath("organizations", organizationSlug(own[0].organization)),
      note: true,
      weight: own[0].length
    });
  });
  return topics;
}

function allTimeWinners(data: Dataset, event: string): ResultRecord[] {
  return data.rows
    .filter((row) => row.event_name === event && isWinner(row))
    .sort((a, b) => a.time_seconds - b.time_seconds || a.year - b.year);
}

type RankedWinner = { row: ResultRecord; rank: number; total: number; best: ResultRecord };

function rankAmongHistory(data: Dataset, row: ResultRecord): RankedWinner | null {
  const history = allTimeWinners(data, row.event_name);
  const rank = history.findIndex((r) => r.id === row.id) + 1;
  if (rank === 0 || history.length < 5) return null;
  return { row, rank, total: history.length, best: history[0] };
}

function bestSentence(first: RankedWinner): string {
  const category = competitionCategoryFor(first.best.competition_name) ?? "";
  return `${first.row.event_name}の歴代1位は${first.best.year}年${competitionTag(category)}の${orgLabel(first.best.organization)}、${formatRaceTime(first.best.time_seconds)}。`;
}

// 3a. 今年の優勝タイムは歴代何位か(大会×年)。並びは「歴代の中での位置(上位何割か)」が良い順で、
// 本数の少ない種目が順位だけで前に来ないようにする
function yearRankByCompetitionTopics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  data.activeCategories.forEach((category) => {
    const year = data.latestYearOf.get(category) ?? data.maxYear;
    const ranked = (data.byCategory.get(category) ?? [])
      .filter((row) => row.year === year && isWinner(row) && isRecordEvent(row.event_name))
      .map((row) => rankAmongHistory(data, row))
      .filter((item): item is RankedWinner => item !== null)
      .sort((a, b) => a.rank / a.total - b.rank / b.total || b.total - a.total || a.row.event_name.localeCompare(b.row.event_name, "ja"));
    if (ranked.length < MIN_LINES) return;
    topics.push({
      key: `year-rank:${category}:${year}`,
      kind: "year_rank",
      timing: "post",
      category,
      title: `${competitionShortName(category)}${year}、優勝タイムの歴代順位(2009年以降の決勝)`,
      lines: ranked.slice(0, MAX_LINES).map((item) => `${item.rank}位　${item.row.event_name} ${orgLabel(item.row.organization)}`),
      sentence: bestSentence(ranked[0]),
      url: encodePath("records", ranked[0].row.event_name),
      note: false,
      weight: ranked.length
    });
  });
  return topics;
}

// 3b. 種目ごとに、今年の各大会の優勝タイムが歴代何位か(3大会以上で行われた種目)
function yearRankByEventTopics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  const year = data.maxYear;
  const byEvent = groupBy(
    data.rows.filter((row) => row.year === year && isWinner(row) && isRecordEvent(row.event_name)),
    (row) => row.event_name
  );
  byEvent.forEach((rows, event) => {
    const ranked = rows
      .map((row) => rankAmongHistory(data, row))
      .filter((item): item is RankedWinner => item !== null)
      .sort((a, b) => a.rank - b.rank);
    if (ranked.length < MIN_LINES) return;
    topics.push({
      key: `year-rank-event:${event}:${year}`,
      kind: "year_rank",
      timing: "any",
      category: null,
      title: `${event}、${year}年の優勝タイムは歴代何位か(決勝${ranked[0].total}本)`,
      lines: ranked.map((item) => `${item.rank}位　${formatTimeDisplay(item.row.time_seconds)} ${orgLabel(item.row.organization)}(${competitionTag(competitionCategoryFor(item.row.competition_name) ?? "")})`),
      sentence: bestSentence(ranked[0]),
      url: encodePath("records", event),
      note: false,
      weight: ranked[0].total
    });
  });
  return topics;
}

// 4. 歴代最速 Top5(種目)
function allTimeTop5Topics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  const events = Array.from(new Set(data.rows.map((row) => row.event_name))).filter(isRecordEvent).sort((a, b) => a.localeCompare(b, "ja"));
  events.forEach((event) => {
    const history = allTimeWinners(data, event);
    if (history.length < 5) return;
    const top = history.slice(0, 5);
    topics.push({
      key: `top5:${event}:${data.maxYear}`,
      kind: "all_time_top5",
      timing: "any",
      category: null,
      title: `${event}、決勝の優勝タイム歴代5本`,
      lines: top.map((row) => `${formatTimeDisplay(row.time_seconds)}　${orgLabel(row.organization)}(${row.year} ${competitionTag(competitionCategoryFor(row.competition_name) ?? "")})`),
      sentence: `1位と5位の差は${formatMargin(top[4].time_seconds - top[0].time_seconds)}。`,
      url: encodePath("records", event),
      minLines: 5,
      note: false,
      weight: history.length
    });
  });
  return topics;
}

type Margin = { margin: number; first: ResultRecord; second: ResultRecord; category: string };

function finalMargins(rows: ResultRecord[]): Margin[] {
  const byRace = groupBy(
    rows.filter((row) => row.final_group === "Final A" && (row.rank === 1 || row.rank === 2) && row.time_seconds > 0),
    (row) => `${row.year}|${row.competition_name}|${row.event_name}`
  );
  const margins: Margin[] = [];
  byRace.forEach((pair) => {
    const first = pair.find((row) => row.rank === 1);
    const second = pair.find((row) => row.rank === 2);
    if (!first || !second) return;
    const margin = second.time_seconds - first.time_seconds;
    if (margin < 0) return;
    margins.push({ margin, first, second, category: competitionCategoryFor(first.competition_name) ?? "" });
  });
  return margins.sort((a, b) => a.margin - b.margin || b.first.year - a.first.year);
}

function marginLine(item: Margin, withCompetition: boolean): string {
  const where = withCompetition ? `${item.first.year} ${competitionTag(item.category)}` : String(item.first.year);
  return `${formatMargin(item.margin)}　${where} ${item.first.event_name} ${orgLabel(item.first.organization)}／${orgLabel(item.second.organization)}`;
}

// 5. 1位と2位の最小着差(全体と、大会ごと)
function closestMarginTopics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  const all = finalMargins(data.rows);
  if (all.length >= 5) {
    const underOneSecond = all.filter((item) => item.margin < 1).length;
    topics.push({
      key: `margins:${data.maxYear}`,
      kind: "closest_margins",
      timing: "any",
      category: null,
      title: "1位と2位の差が小さかった決勝(2009年以降)",
      lines: all.slice(0, 5).map((item) => marginLine(item, true)),
      sentence: `差が1秒未満の決勝は${underOneSecond}本。`,
      url: encodePath("results", String(all[0].first.year), all[0].first.competition_name),
      note: false,
      weight: all.length
    });
  }
  data.activeCategories.forEach((category) => {
    const own = all.filter((item) => item.category === category);
    if (own.length < 5) return;
    const underOneSecond = own.filter((item) => item.margin < 1).length;
    topics.push({
      key: `margins:${category}:${data.latestYearOf.get(category)}`,
      kind: "closest_margins",
      timing: "pre",
      category,
      title: `${competitionShortName(category)}で1位と2位の差が小さかった決勝(2009年以降)`,
      lines: own.slice(0, 5).map((item) => marginLine(item, false)),
      sentence: `差が1秒未満の決勝は${underOneSecond}本。`,
      url: encodePath("results", String(own[0].first.year), own[0].first.competition_name),
      note: false,
      weight: own.length
    });
  });
  return topics;
}

// 「浅井 奏音（トヨタ自動車RC）」のような所属つきの名前から所属を落とす
export function athleteDisplayName(crewName: string): string {
  return crewName.replace(/[（(].*?[）)]\s*$/, "").trim();
}

// 6. シングルスカルの優勝回数(種目ごと)
function scullerWinTopics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  const wins = data.rows.filter((row) => isAthleteRecord(row) && isWinner(row));
  const byEvent = groupBy(wins, (row) => row.event_name);
  byEvent.forEach((eventRows, event) => {
    const byName = groupBy(eventRows, (row) => athleteDisplayName(row.crew_name));
    const ranked = Array.from(byName.entries())
      .map(([name, rows]) => ({ name, count: rows.length, rows: [...rows].sort((a, b) => a.year - b.year) }))
      .filter((item) => item.count >= 2)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ja"));
    if (ranked.length < MIN_LINES) return;
    const top = ranked[0];
    const latest = top.rows[top.rows.length - 1];
    topics.push({
      key: `scullers:${event}:${data.maxYear}`,
      kind: "sculler_wins",
      timing: "any",
      category: null,
      title: `${event}、決勝の優勝回数(2009年以降)`,
      lines: ranked.slice(0, MAX_LINES).map((item) => `${item.count}回　${item.name}`),
      sentence: `${top.name}の優勝は${top.rows[0].year}年から${latest.year}年まで。`,
      url: encodePath("athletes", latest.crew_name),
      note: true,
      weight: eventRows.length
    });
  });
  return topics;
}

// 7. 今年の団体別優勝数(大会×年×男女)
function goldsByGenderTopics(data: Dataset): Topic[] {
  const topics: Topic[] = [];
  data.activeCategories.forEach((category) => {
    const year = data.latestYearOf.get(category) ?? data.maxYear;
    const winners = (data.byCategory.get(category) ?? []).filter((row) => row.year === year && isWinner(row));
    (["男子", "女子"] as const).forEach((gender) => {
      const own = winners.filter((row) => genderOf(row.event_name) === gender);
      if (own.length < MIN_LINES) return;
      const counts = Array.from(groupBy(own, (row) => row.organization).entries())
        .map(([org, rows]) => ({ org, count: rows.length }))
        .sort((a, b) => b.count - a.count || a.org.localeCompare(b.org, "ja"));
      if (counts.length < 2) return; // 1団体が総なめなら並びにならない
      topics.push({
        key: `golds:${category}:${year}:${gender}`,
        kind: "golds_by_gender",
        timing: "post",
        category,
        title: `${competitionShortName(category)}${year}、${gender}種目の優勝数`,
        lines: counts.slice(0, MAX_LINES).map((item) => `${item.count}勝　${orgLabel(item.org)}`),
        sentence: `${gender}${own.length}種目の優勝は${counts.length}団体に分かれた。`,
        url: resultsPath(data.rows, category, year),
        note: false,
        weight: own.length
      });
    });
  });
  return topics;
}

// 8. 前回大会の優勝クルー(大会の前の週だけ)
function prevWinnersTopics(data: Dataset, options: BuildOptions, today: string): Topic[] {
  const topics: Topic[] = [];
  options.schedule.forEach((competition) => {
    const until = dayDiff(today, competition.start);
    if (until < 0 || until > PRE_WINDOW_DAYS) return;
    const category = competition.category;
    const prevYear = data.latestYearOf.get(category);
    if (!prevYear || prevYear >= Number(competition.start.slice(0, 4))) return;
    const categoryRows = data.byCategory.get(category) ?? [];
    const winners = categoryRows.filter((row) => row.year === prevYear && isWinner(row));
    // その前の大会(開催の無い年はまたぐ)でも同じ団体が優勝していた種目の数
    const repeatCount = (rows: ResultRecord[]) =>
      rows.filter((row) => {
        const earlier = winnersByYear(categoryRows.filter((r) => r.year < prevYear && r.event_name === row.event_name));
        const lastYear = Math.max(...earlier.keys());
        return Number.isFinite(lastYear) && earlier.get(lastYear)!.organization === row.organization;
      }).length;
    const groups: Array<{ suffix: string; rows: ResultRecord[] }> =
      winners.length > MAX_LINES
        ? (["男子", "女子"] as const).map((gender) => ({ suffix: gender, rows: winners.filter((row) => genderOf(row.event_name) === gender) }))
        : [{ suffix: "", rows: winners }];
    groups.forEach(({ suffix, rows }) => {
      if (rows.length < MIN_LINES) return;
      const sorted = [...rows].sort((a, b) => a.event_name.localeCompare(b.event_name, "ja"));
      topics.push({
        key: `prev-winners:${category}:${prevYear}${suffix ? `:${suffix}` : ""}`,
        kind: "prev_winners",
        timing: "pre_only",
        category,
        title: `${competitionShortName(category)}${prevYear}の優勝クルー${suffix ? `(${suffix})` : ""}`,
        lines: sorted.slice(0, MAX_LINES).map((row) => `${row.event_name}　${orgLabel(row.organization)}`),
        sentence: `このうち${repeatCount(sorted)}種目は、その前の大会からの連覇。`,
        url: resultsPath(data.rows, category, prevYear),
        note: false,
        weight: rows.length
      });
    });
  });
  return topics;
}

/** 今日の時点で作れる候補をすべて返す */
export function buildTopics(rows: ResultRecord[], today: string, options: BuildOptions): Topic[] {
  if (rows.length === 0) return [];
  const data = prepare(rows);
  return [
    ...yearsSinceWinTopics(data, options),
    ...streakTopics(data),
    ...yearRankByCompetitionTopics(data),
    ...yearRankByEventTopics(data),
    ...allTimeTop5Topics(data),
    ...closestMarginTopics(data),
    ...scullerWinTopics(data),
    ...goldsByGenderTopics(data),
    ...prevWinnersTopics(data, options, today)
  ];
}

/** X の重みづけでの長さ(CJK・全角は 2、URL は 23、それ以外は 1) */
export function xWeightedLength(text: string): number {
  let length = 0;
  const withoutUrls = text.replace(/https?:\/\/\S+/g, () => {
    length += 23;
    return "";
  });
  for (const ch of withoutUrls) {
    const code = ch.codePointAt(0) ?? 0;
    length += code >= 0x1100 ? 2 : 1;
  }
  return length;
}

function render(topic: Topic, lines: string[], options: FormatOptions): string {
  const note = topic.note ? `\n${DATA_NOTE}` : "";
  const tags = options.hashtags.length > 0 ? `\n${options.hashtags.join(" ")}` : "";
  return `${topic.title}\n\n${lines.join("\n")}\n\n${topic.sentence}${note}\n${options.siteUrl}${topic.url}${tags}`;
}

/** 文面にする。上限を超えたら並びを MIN_LINES まで削り、それでも超えるなら null */
export function formatPost(topic: Topic, options: FormatOptions): string | null {
  // 生成側が出した本数が MIN_LINES より少ない話題(連覇が2件など)はそのまま出す
  const floor = Math.min(topic.lines.length, Math.max(MIN_LINES, topic.minLines ?? MIN_LINES));
  for (let count = Math.min(topic.lines.length, MAX_LINES); count >= floor; count -= 1) {
    const text = render(topic, topic.lines.slice(0, count), options);
    if (xWeightedLength(text) <= X_MAX_WEIGHTED_LENGTH) return text;
  }
  return null;
}

export type PickContext = {
  today: string;
  schedule: ScheduledCompetitionLike[];
  /** その大会の年の結果が収録済みか(結果が入った週の判定に使う) */
  hasResults: (competition: ScheduledCompetitionLike) => boolean;
};

export function upcomingCategory(context: PickContext): string | null {
  const hit = context.schedule
    .filter((c) => {
      const until = dayDiff(context.today, c.start);
      return until >= 0 && until <= PRE_WINDOW_DAYS;
    })
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  return hit?.category ?? null;
}

export function justFinishedCategory(context: PickContext): string | null {
  const hit = context.schedule
    .filter((c) => {
      const since = dayDiff(c.end, context.today);
      return since >= 0 && since <= POST_WINDOW_DAYS && context.hasResults(c);
    })
    .sort((a, b) => b.end.localeCompare(a.end))[0];
  return hit?.category ?? null;
}

/**
 * 1本選ぶ。大会の前の週はその大会の pre、結果が入った週はその大会の post を優先し、
 * それ以外は pre_only を除く全候補から、直前と同じ種類を避け、投稿の少ない種類を先にし、同じ種類の中では weight の大きいものを先にする。
 * 1年以内に出した key は出さない。
 */
export function pickTopic(topics: Topic[], posted: PostedEntry[], context: PickContext): Topic | null {
  const recent = new Set(posted.filter((p) => dayDiff(p.date, context.today) < REPOST_AFTER_DAYS).map((p) => p.key));
  const fresh = topics.filter((t) => !recent.has(t.key));
  const lastKind = [...posted].sort((a, b) => a.date.localeCompare(b.date)).pop()?.kind ?? null;
  const kindCount = new Map<TopicKind, number>();
  posted.forEach((p) => kindCount.set(p.kind, (kindCount.get(p.kind) ?? 0) + 1));
  const order = (list: Topic[]) =>
    [...list].sort(
      (a, b) =>
        Number(a.kind === lastKind) - Number(b.kind === lastKind) ||
        (kindCount.get(a.kind) ?? 0) - (kindCount.get(b.kind) ?? 0) ||
        b.weight - a.weight ||
        a.key.localeCompare(b.key, "ja")
    );

  const pre = upcomingCategory(context);
  if (pre) {
    const own = order(fresh.filter((t) => t.category === pre && (t.timing === "pre" || t.timing === "pre_only")));
    // 前回の優勝クルーを先に、次に遠ざかる年数などを出す
    const first = own.find((t) => t.timing === "pre_only") ?? own[0];
    if (first) return first;
  }
  const post = justFinishedCategory(context);
  if (post) {
    const own = order(fresh.filter((t) => t.category === post && t.timing === "post"));
    if (own[0]) return own[0];
  }
  return order(fresh.filter((t) => t.timing !== "pre_only"))[0] ?? null;
}
