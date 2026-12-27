// X の投稿文を作る CLI(x-topics.ts・x-results.ts)が共通で使うデータの読み込み。
// data/results/*.json と data/schedule.json を直接読む(next のビルドは要らない)。

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeRecord, type ResultRecord } from "../lib/results-core";
import type { ScheduledCompetitionLike } from "../lib/x-topics";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function todayInTokyo(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function loadResults(): ResultRecord[] {
  const index = readJson<{ years: number[] }>(join(root, "data", "results", "index.json"));
  return index.years.flatMap((year) => readJson<ResultRecord[]>(join(root, "data", "results", `${year}.json`)).map(normalizeRecord));
}

export function loadSchedule(): ScheduledCompetitionLike[] {
  return readJson<{ competitions: ScheduledCompetitionLike[] }>(join(root, "data", "schedule.json")).competitions;
}
