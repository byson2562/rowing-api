// 大会の結果の告知を出す CLI(仕様は docs/x-results-posts.md)。
//
//   npx tsx scripts/x-results.ts [--today YYYY-MM-DD] [--out f]
//
//   --posted <path>  投稿履歴(既定 ../.github/x-posts/results-posted.json)
//   --out <path>     { key, date, url, text, times, complete } を書く
//
// 終了コード 3 は「出すものが無い」(大会の最終日〜2日後でない・結果がそろっていない・投稿済み)。

import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { buildResultsPost, finishedCompetition } from "../lib/x-results";
import { loadResults, loadSchedule, readJson, root, todayInTokyo } from "./x-data";

function main() {
  let today = todayInTokyo();
  let posted = join(root, "..", ".github", "x-posts", "results-posted.json");
  let out: string | null = null;
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--today") today = argv[++i];
    else if (argv[i] === "--posted") posted = resolve(argv[++i]);
    else if (argv[i] === "--out") out = resolve(argv[++i]);
    else throw new Error(`不明な引数: ${argv[i]}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error(`--today は YYYY-MM-DD: ${today}`);

  const nothing = (reason: string) => {
    console.error(reason);
    process.exitCode = 3;
  };
  const competition = finishedCompetition(loadSchedule(), today);
  if (!competition) return nothing(`${today} は大会の最終日〜2日後ではありません`);
  const post = buildResultsPost(loadResults(), competition, today, {
    siteUrl: "https://regattanavi.jp",
    hashtags: ["#ローイング"]
  });
  if (!post) return nothing(`${competition.name} の結果がまだそろっていません`);
  // 履歴が読めないときは二重投稿を避けるため、ここで落とす
  const history = readJson<{ posts: Array<{ key: string }> }>(posted).posts;
  if (history.some((entry) => entry.key === post.key)) return nothing(`${competition.name} の告知は投稿済みです`);

  const json = JSON.stringify({ ...post, date: today }, null, 2);
  if (out) writeFileSync(out, `${json}\n`);
  console.log(json);
}

main();
