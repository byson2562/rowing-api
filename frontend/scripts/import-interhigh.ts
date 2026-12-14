// インターハイ(全日本高等学校選手権競漕大会)の決勝結果を、高校総体の記録報告書 PDF から取り込む。
// 仕様は docs/interhigh-spec.md。読み取りの本体は lib/interhigh-parse.ts。
//
//   npx tsx scripts/import-interhigh.ts --year 2026 --pdf <記録報告書.pdf> --competition 第74回全日本高等学校選手権競漕大会 [--dry-run]
//
// 記録報告書は JARA の大会ページ(https://www.jara.or.jp/race/<年>/<年>interhigh.html。当年度は race/current/)の
// 「レース結果」にリンクがある。大会名も同じページの見出しを写す。
// PDF の文字の取り出しに poppler の pdftotext を使う(macOS は `brew install poppler`)。
//
// 書き出すもの:
//   data/interhigh/<年>.json      決勝の結果(id は INTERHIGH_ID_BASE + (年 - 2000) * 1000 + 連番。同じ PDF なら同じ id)
//   data/interhigh/index.json     年と件数
//   lib/interhigh-loader.ts       年の case(無ければ足す)
//   data/organizations.json       新しい学校(種類 high_school と都道府県)。既存の学校に都道府県が無ければ足す

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { INTERHIGH_ID_BASE } from "../lib/interhigh-loader";
import { parseInterhighFinals } from "../lib/interhigh-parse";
import type { OrganizationEntry } from "../lib/organizations";
import type { ResultRecord } from "../lib/results-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "data", "interhigh");
const ledgerPath = join(root, "data", "organizations.json");
const loaderPath = join(root, "lib", "interhigh-loader.ts");

type Args = { year: number; pdf: string; competition: string; dryRun: boolean };

function parseArgs(argv: string[]): Args {
  const get = (name: string) => {
    const index = argv.indexOf(name);
    return index >= 0 ? argv[index + 1] : undefined;
  };
  const year = Number(get("--year"));
  const pdf = get("--pdf");
  const competition = get("--competition");
  if (!Number.isInteger(year) || year < 2000 || year > 2999 || !pdf || !competition) {
    throw new Error("使い方: --year YYYY --pdf <記録報告書.pdf> --competition <大会名> [--dry-run]");
  }
  if (!/全日本高等学校選手権/.test(competition)) throw new Error(`大会名が全日本高等学校選手権ではない: ${competition}`);
  return { year, pdf, competition, dryRun: argv.includes("--dry-run") };
}

function formatTime(seconds: number): string {
  const centis = Math.round(seconds * 100);
  const minutes = Math.floor(centis / 6000);
  const rest = centis % 6000;
  return [minutes, Math.floor(rest / 100), rest % 100].map((n) => String(n).padStart(2, "0")).join(":");
}

function readLedger(): Record<string, OrganizationEntry> {
  return JSON.parse(readFileSync(ledgerPath, "utf8")) as Record<string, OrganizationEntry>;
}

// 1団体1行にして差分を読みやすくする。区切りの後ろに空白を入れる(data/organizations.json の書式)
function formatValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(formatValue).join(", ")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${formatValue(v)}`).join(", ")}}`;
  }
  return JSON.stringify(value);
}

function writeLedger(ledger: Record<string, OrganizationEntry>): void {
  const keys = Object.keys(ledger).sort();
  const lines = keys.map((key, i) => `  ${JSON.stringify(key)}: ${formatValue(ledger[key])}${i < keys.length - 1 ? "," : ""}`);
  writeFileSync(ledgerPath, `{\n${lines.join("\n")}\n}\n`);
}

function canonicalName(ledger: Record<string, OrganizationEntry>, name: string): string {
  if (ledger[name]) return name;
  const found = Object.entries(ledger).find(([, entry]) => entry.aliases?.includes(name));
  return found ? found[0] : name;
}

function addLoaderCase(year: number): boolean {
  const content = readFileSync(loaderPath, "utf8");
  if (new RegExp(`^\\s*case ${year}:\\s*$`, "m").test(content)) return false;
  const defaultLine = /^([ \t]*)default:\s*$/m;
  const matched = content.match(defaultLine);
  if (!matched) throw new Error(`${loaderPath} に default: が無い`);
  const indent = matched[1];
  const addition = `${indent}case ${year}:\n${indent}  return (await import("../data/interhigh/${year}.json")).default as ResultRecord[];\n`;
  writeFileSync(loaderPath, content.replace(defaultLine, `${addition}${matched[0]}`));
  return true;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const text = execFileSync("pdftotext", ["-layout", args.pdf, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const dates = [...text.matchAll(/(\d{4})年\s*\d{1,2}月\s*\d{1,2}日/g)].map((m) => Number(m[1]));
  if (!dates.includes(args.year)) throw new Error(`PDF の日付に ${args.year} 年が無い(別の年の記録報告書では?)`);

  const finals = parseInterhighFinals(text);
  if (finals.length === 0) throw new Error("決勝の結果が読めなかった");

  const ledger = readLedger();
  const ledgerChanges: string[] = [];
  const records: ResultRecord[] = finals.map((row, index) => {
    const organization = canonicalName(ledger, row.organization);
    const crewName = row.crew_name === row.organization ? organization : row.crew_name;
    const entry = ledger[organization];
    if (!entry) {
      ledger[organization] = { type: "high_school", prefecture: row.prefecture };
      ledgerChanges.push(`追加 ${organization}(${row.prefecture})`);
    } else {
      if (entry.type !== "high_school") throw new Error(`${organization} は台帳で ${entry.type}(高校ではない)`);
      if (entry.prefecture && entry.prefecture !== row.prefecture) {
        // 別の県に同じ名前の学校がある。台帳の名前を「◯◯高校（県名）」のように分けてから取り込み直す
        throw new Error(`${organization} の都道府県が台帳(${entry.prefecture})と記録報告書(${row.prefecture})で違う`);
      }
      if (!entry.prefecture) {
        entry.prefecture = row.prefecture;
        ledgerChanges.push(`都道府県 ${organization} → ${row.prefecture}`);
      }
    }
    return {
      id: INTERHIGH_ID_BASE + (args.year - 2000) * 1000 + index + 1,
      year: args.year,
      competition_name: args.competition,
      event_name: row.event_name,
      final_group: "Final A",
      crew_name: crewName,
      organization,
      rank: row.rank,
      time_seconds: row.time_seconds,
      time_display: formatTime(row.time_seconds),
      distance_m: 1000
    };
  });

  const events = new Set(records.map((record) => record.event_name));
  console.log(`${args.year} ${args.competition}: 決勝 ${events.size} 種目・${records.length} 行`);
  ledgerChanges.forEach((change) => console.log(`  台帳: ${change}`));
  if (args.dryRun) {
    records.forEach((r) => console.log(`  ${r.event_name} ${r.rank} ${r.crew_name}(${r.organization}) ${r.time_display}`));
    console.log("--dry-run のため書き出していません");
    return;
  }

  writeFileSync(join(dataDir, `${args.year}.json`), JSON.stringify(records));
  const indexPath = join(dataDir, "index.json");
  const years = (JSON.parse(readFileSync(indexPath, "utf8")) as { years: number[] }).years;
  const allYears = [...new Set([...years, args.year])].sort((a, b) => a - b);
  const total = allYears.reduce((sum, year) => {
    const path = join(dataDir, `${year}.json`);
    return sum + (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as unknown[]).length : 0);
  }, 0);
  writeFileSync(indexPath, JSON.stringify({ years: allYears, total_count: total }));
  writeLedger(ledger);
  const added = addLoaderCase(args.year);
  console.log(`書き出し: data/interhigh/${args.year}.json, index.json, organizations.json${added ? ", interhigh-loader.ts に case を追加" : ""}`);
}

main();
