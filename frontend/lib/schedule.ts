// 「次の大会」の判定。data/schedule.json(協会の日程ページから作る年度日程)と収録データを突き合わせ、
// ホームの帯に出す1件を決める。サイトは静的ビルドなので「今日」はビルド時の日付(JST)で固定される。
import scheduleJson from "../data/schedule.json";
import { allResults, competitionCategoryOf, type ResultRecord } from "./results-data";

export type ScheduledCompetition = {
  name: string;
  category: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  venue: string;
  url: string;
  guide?: string; // 関連するガイド記事の slug
  alias?: string; // 通称(インカレ など)
  area?: string; // 開催地(都道府県・市)
  course?: string; // コース名
};

/** /schedule の一覧の1行。category があれば当サイトが結果を収録している大会(併催を含む) */
export type SeasonEvent = {
  name: string;
  alias?: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  area: string; // 開催地(国内は都道府県・市、国際大会は国・都市)
  course?: string;
  url?: string; // 主催者の大会ページ
  category?: string;
  guide?: string;
};

export type SeasonRow = SeasonEvent & {
  resultsHref: string | null; // 収録済みの大会ページ。未収録・収録対象外は null
};

export type ScheduleStatus = "upcoming" | "ongoing" | "awaiting_results";

export type FeaturedCompetition = {
  status: ScheduleStatus;
  competition: ScheduledCompetition;
  daysUntil: number; // upcoming のとき開始日までの日数(0=当日)
};

const schedule = scheduleJson as {
  source: string;
  updatedAt: string;
  season: number;
  nextSeasonNote: string;
  competitions: ScheduledCompetition[];
  previousCompetitions?: ScheduledCompetition[]; // 前の年度。新年度の最初の大会が終わるまで「最新の大会」を出すのに使う
  otherDomestic: SeasonEvent[];
  international: SeasonEvent[];
};

// 「次の大会」を出すのは開始が何日先まで、か。遠すぎる大会を出し続けないための上限
const UPCOMING_WINDOW_DAYS = 90;

/** JST の今日を YYYY-MM-DD で返す */
export function todayInTokyo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now);
}

function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * 日程と「収録済みか」から、帯に出す1件を選ぶ。
 * 優先順: 開催中 > 終了して結果待ち(収録前) > 90日以内に始まる次の大会。該当なしは null。
 */
export function pickFeaturedCompetition(
  competitions: ScheduledCompetition[],
  today: string,
  hasResults: (competition: ScheduledCompetition) => boolean
): FeaturedCompetition | null {
  const sorted = [...competitions].sort((a, b) => a.start.localeCompare(b.start));

  const ongoing = sorted.find((c) => c.start <= today && today <= c.end);
  if (ongoing) return { status: "ongoing", competition: ongoing, daysUntil: 0 };

  const awaiting = sorted.filter((c) => c.end < today && !hasResults(c)).pop();
  if (awaiting) return { status: "awaiting_results", competition: awaiting, daysUntil: 0 };

  const upcoming = sorted.find((c) => c.start > today);
  if (upcoming) {
    const daysUntil = dayDiff(today, upcoming.start);
    if (daysUntil <= UPCOMING_WINDOW_DAYS) return { status: "upcoming", competition: upcoming, daysUntil };
  }
  return null;
}

/** 終わった大会のうち、結果を収録済みで最後に終わった1件。該当なしは null */
export function pickLatestFinished(
  competitions: ScheduledCompetition[],
  today: string,
  hasResults: (competition: ScheduledCompetition) => boolean
): ScheduledCompetition | null {
  return (
    [...competitions]
      .filter((c) => c.end < today && hasResults(c))
      .sort((a, b) => b.end.localeCompare(a.end))[0] ?? null
  );
}

/** その年の結果。allResults は収録の無い年を渡すと全年を返すので、開催前の年度のためにここで年を絞る */
async function resultsOfYear(year: number): Promise<ResultRecord[]> {
  return (await allResults({ year: String(year) }, { includeShortCourse: true })).filter((row) => row.year === year);
}

/** 収録データに、その大会(同じ年・同じカテゴリ)の結果があるか */
export async function hasRecordedResults(competition: ScheduledCompetition): Promise<boolean> {
  const year = Number(competition.start.slice(0, 4));
  const rows = await resultsOfYear(year);
  return rows.some((row) => competitionCategoryOf(row.competition_name) === competition.category);
}

/** ホーム用: ビルド時の今日で判定した「次の大会」 */
export async function featuredCompetition(now: Date = new Date()): Promise<FeaturedCompetition | null> {
  const today = todayInTokyo(now);
  const recorded = new Map<string, boolean>();
  for (const c of schedule.competitions) recorded.set(c.name, await hasRecordedResults(c));
  return pickFeaturedCompetition(schedule.competitions, today, (c) => recorded.get(c.name) ?? false);
}

/**
 * ホーム用: ビルド時の今日で、最後に終わった収録済みの大会と、収録データ上の大会名(併催名を含む)。
 * 取り込みの順ではなく日程で決める(過去年の大会を後から取り込んでも「最新」がずれない)
 */
export async function latestFinishedCompetition(
  now: Date = new Date()
): Promise<{ scheduled: ScheduledCompetition; year: number; competition: string } | null> {
  const today = todayInTokyo(now);
  const recorded = new Map<string, boolean>();
  const competitions = [...(schedule.previousCompetitions ?? []), ...schedule.competitions];
  for (const c of competitions) recorded.set(c.name, await hasRecordedResults(c));
  const latest = pickLatestFinished(competitions, today, (c) => recorded.get(c.name) ?? false);
  if (!latest) return null;
  const year = Number(latest.start.slice(0, 4));
  const rows = await resultsOfYear(year);
  const competition = rows.find((row) => competitionCategoryOf(row.competition_name) === latest.category)?.competition_name;
  return competition ? { scheduled: latest, year, competition } : null;
}

/**
 * /schedule 用: 大会を開催日順(開始日 → 終了日 → 渡した順)に並べ、収録済みの大会ページを付ける。
 * 「開催中」「終了」のような日付で変わる状態は付けない(静的ビルドなので再ビルドまで古いままになる)。
 */
export function buildSeasonRows(
  events: SeasonEvent[],
  resultsHrefOf: (event: SeasonEvent) => string | null
): SeasonRow[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort(
      (a, b) =>
        a.event.start.localeCompare(b.event.start) || a.event.end.localeCompare(b.event.end) || a.index - b.index
    )
    .map(({ event }) => ({ ...event, resultsHref: event.category ? resultsHrefOf(event) : null }));
}

/** 年度の情報(/schedule の見出し・注記に出す) */
export function seasonInfo() {
  return {
    season: schedule.season,
    nextSeasonNote: schedule.nextSeasonNote,
    source: schedule.source,
    updatedAt: schedule.updatedAt
  };
}

/** /schedule 用: 国内大会(収録している大会+それ以外)を開催日順に返す */
export async function listDomesticSchedule(): Promise<SeasonRow[]> {
  const recorded: SeasonEvent[] = schedule.competitions.map((c) => ({
    name: c.name,
    alias: c.alias,
    start: c.start,
    end: c.end,
    area: c.area ?? c.venue,
    course: c.course,
    url: c.url,
    category: c.category,
    guide: c.guide
  }));
  const events = [...recorded, ...schedule.otherDomestic];

  // 年ごとに「カテゴリ → 収録している大会名」を引けるようにする
  const recordedNames = new Map<string, Map<string, string>>();
  for (const year of new Set(events.filter((e) => e.category).map((e) => e.start.slice(0, 4)))) {
    const byCategory = new Map<string, string>();
    (await resultsOfYear(Number(year))).forEach((row) => {
      const category = competitionCategoryOf(row.competition_name);
      if (category && !byCategory.has(category)) byCategory.set(category, row.competition_name);
    });
    recordedNames.set(year, byCategory);
  }

  return buildSeasonRows(events, (event) => {
    const year = event.start.slice(0, 4);
    const name = event.category ? recordedNames.get(year)?.get(event.category) : undefined;
    return name ? `/results/${year}/${encodeURIComponent(name)}` : null;
  });
}

/** /schedule 用: 国際大会を開催日順に返す */
export function listInternationalSchedule(): SeasonRow[] {
  return buildSeasonRows(schedule.international, () => null);
}

/** 「10月23日(金)〜25日(日)」のような日程表記 */
export function formatDateRange(start: string, end: string): string {
  const fmt = (iso: string, withMonth: boolean) => {
    // 正午UTCの時刻で曜日を取ると、タイムゾーンに関係なくその日付の曜日になる
    const weekday = ["日", "月", "火", "水", "木", "金", "土"][new Date(`${iso}T12:00:00Z`).getUTCDay()];
    const month = Number(iso.slice(5, 7));
    const day = Number(iso.slice(8, 10));
    return `${withMonth ? `${month}月` : ""}${day}日(${weekday})`;
  };
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  if (start === end) return fmt(start, true);
  return `${fmt(start, true)}〜${fmt(end, !sameMonth)}`;
}
