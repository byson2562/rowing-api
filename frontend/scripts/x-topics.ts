// X に出す「データの話題」の候補を出す CLI(仕様は docs/x-data-posts.md)。
//
//   npx tsx scripts/x-topics.ts --list [--today YYYY-MM-DD]            候補をすべて出す(key / 種類 / 長さ)
//   npx tsx scripts/x-topics.ts --pick [--today YYYY-MM-DD] [--out f]   1本選んで { key, kind, url, text } を JSON で出す
//   npx tsx scripts/x-topics.ts --preview [--today YYYY-MM-DD]          候補の本文をすべて表示する(目で確かめる用)
//
//   --posted <path>     投稿履歴(既定 ../.github/x-posts/posted.json)
//   --hashtags "#a #b"  ハッシュタグ(既定 "#ローイング")
//   --site <url>        サイトの URL(既定 https://regattanavi.jp)
//
// data/results/*.json と data/schedule.json を直接読む(next のビルドは要らない)。

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeRecord, type ResultRecord } from "../lib/results-core";
import { competitionCategoryFor } from "../lib/results-core";
import {
  buildTopics,
  formatPost,
  pickTopic,
  xWeightedLength,
  type PostedEntry,
  type ScheduledCompetitionLike,
  type Topic
} from "../lib/x-topics";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

type Args = {
  mode: "list" | "pick" | "preview";
  today: string;
  posted: string;
  out: string | null;
  hashtags: string[];
  site: string;
};

function todayInTokyo(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    mode: "pick",
    today: todayInTokyo(),
    posted: join(root, "..", ".github", "x-posts", "posted.json"),
    out: null,
    hashtags: ["#ローイング"],
    site: "https://regattanavi.jp"
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--list") args.mode = "list";
    else if (arg === "--pick") args.mode = "pick";
    else if (arg === "--preview") args.mode = "preview";
    else if (arg === "--today") args.today = argv[++i];
    else if (arg === "--posted") args.posted = resolve(argv[++i]);
    else if (arg === "--out") args.out = resolve(argv[++i]);
    else if (arg === "--hashtags") args.hashtags = argv[++i].split(/\s+/).filter(Boolean);
    else if (arg === "--site") args.site = argv[++i].replace(/\/$/, "");
    else throw new Error(`不明な引数: ${arg}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(args.today)) throw new Error(`--today は YYYY-MM-DD: ${args.today}`);
  return args;
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function loadResults(): ResultRecord[] {
  const index = readJson<{ years: number[] }>(join(root, "data", "results", "index.json"));
  return index.years.flatMap((year) => readJson<ResultRecord[]>(join(root, "data", "results", `${year}.json`)).map(normalizeRecord));
}

function loadSchedule(): ScheduledCompetitionLike[] {
  return readJson<{ competitions: ScheduledCompetitionLike[] }>(join(root, "data", "schedule.json")).competitions;
}

function loadPosted(path: string): PostedEntry[] {
  try {
    return readJson<{ posts: PostedEntry[] }>(path).posts ?? [];
  } catch {
    return [];
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rows = loadResults();
  const schedule = loadSchedule();
  const posted = loadPosted(args.posted);
  const format = { siteUrl: args.site, hashtags: args.hashtags, minYear: Math.min(...rows.map((r) => r.year)) };

  // 上限に収まらない候補は落とす
  const rendered = new Map<string, string>();
  const topics: Topic[] = buildTopics(rows, args.today, { schedule }).filter((topic) => {
    const text = formatPost(topic, format);
    if (text) rendered.set(topic.key, text);
    return text !== null;
  });

  if (args.mode === "list") {
    topics.forEach((topic) => {
      console.log(`${topic.kind}\t${topic.timing}\t${xWeightedLength(rendered.get(topic.key)!)}\t${topic.key}`);
    });
    console.error(`${topics.length} 件`);
    return;
  }

  if (args.mode === "preview") {
    topics.forEach((topic) => {
      console.log(`===== ${topic.key} (${topic.kind}, ${topic.timing})`);
      console.log(rendered.get(topic.key));
      console.log();
    });
    return;
  }

  const hasResults = (competition: ScheduledCompetitionLike) => {
    const year = Number(competition.start.slice(0, 4));
    return rows.some((row) => row.year === year && competitionCategoryFor(row.competition_name) === competition.category);
  };
  const topic = pickTopic(topics, posted, { today: args.today, schedule, hasResults });
  if (!topic) {
    console.error("出せる候補がありません");
    process.exitCode = 3;
    return;
  }
  const result = { key: topic.key, kind: topic.kind, date: args.today, url: `${args.site}${topic.url}`, text: rendered.get(topic.key)! };
  const json = JSON.stringify(result, null, 2);
  if (args.out) writeFileSync(args.out, `${json}\n`);
  console.log(json);
}

main();
