import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { INTERHIGH_ID_BASE } from "./interhigh-loader";
import { isStandardDistance, raceDistance, type ResultRecord } from "./results-core";

const dataRoot = join(__dirname, "..", "data");
type Index = { years: number[]; total_count: number };

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const jaraIndex = readJson<Index>(join(dataRoot, "results", "index.json"));
const interhighIndex = readJson<Index>(join(dataRoot, "interhigh", "index.json"));
const jaraRows = jaraIndex.years.flatMap((year) => readJson<ResultRecord[]>(join(dataRoot, "results", `${year}.json`)));
const interhighRows = interhighIndex.years.flatMap((year) =>
  readJson<ResultRecord[]>(join(dataRoot, "interhigh", `${year}.json`))
);

describe("レースの距離", () => {
  it("distance_m が無い行は 2000m として扱う", () => {
    expect(raceDistance({})).toBe(2000);
    expect(isStandardDistance({})).toBe(true);
    expect(raceDistance({ distance_m: 1000 })).toBe(1000);
    expect(isStandardDistance({ distance_m: 1000 })).toBe(false);
  });

  it("JARA の大会の行は距離を持たない(すべて 2000m)", () => {
    expect(jaraRows.filter((row) => row.distance_m !== undefined)).toEqual([]);
  });
});

describe("インターハイのデータ(data/interhigh)", () => {
  it("index.json の年とファイル・ローダーの case がそろっている", () => {
    const loader = readFileSync(join(__dirname, "interhigh-loader.ts"), "utf8");
    const cases = [...loader.matchAll(/^\s*case (\d{4}):\s*$/gm)].map((m) => Number(m[1])).sort((a, b) => a - b);
    expect(cases).toEqual([...interhighIndex.years].sort((a, b) => a - b));
    interhighIndex.years.forEach((year) => {
      expect(existsSync(join(dataRoot, "interhigh", `${year}.json`))).toBe(true);
    });
    expect(interhighRows).toHaveLength(interhighIndex.total_count);
  });

  it("行はすべて 1000m で、年は index の年と一致する", () => {
    interhighRows.forEach((row) => expect(row.distance_m).toBe(1000));
    const years = new Set(interhighRows.map((row) => row.year));
    years.forEach((year) => expect(interhighIndex.years).toContain(year));
  });

  it("id は JARA の大会と重ならない", () => {
    interhighRows.forEach((row) => expect(row.id).toBeGreaterThanOrEqual(INTERHIGH_ID_BASE));
    expect(Math.max(0, ...jaraRows.map((row) => row.id))).toBeLessThan(INTERHIGH_ID_BASE);
    const ids = [...jaraRows, ...interhighRows].map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // 選手は氏名だけで1ページにまとめる。同じ年の同じ大会に同じ氏名が別の団体から出ていたら別人の疑いがあるので止める
  // (別人と分かったら docs/interhigh-spec.md §2-5 のとおり分ける)
  // JARA の大会は見ない。デプロイ前にテストが走るので、大会期間中の自動取り込みで当たると結果の公開が止まる
  it("同じ年・同じ大会に、同じ氏名の選手が別の団体から出ていない", () => {
    const affiliations = new Map<string, Set<string>>();
    interhighRows
      .filter((row) => row.event_name.includes("シングルスカル") && row.crew_name !== row.organization)
      .forEach((row) => {
        const key = `${row.year}|${row.competition_name}|${row.crew_name}`;
        affiliations.set(key, (affiliations.get(key) ?? new Set()).add(row.organization));
      });
    const conflicts = [...affiliations].filter(([, orgs]) => orgs.size > 1).map(([key, orgs]) => `${key}: ${[...orgs].join(" / ")}`);
    expect(conflicts).toEqual([]);
  });

  it("同じ結果(年・大会・種目・組・クルー・団体・順位)が重複していない", () => {
    const keys = interhighRows.map((row) =>
      [row.year, row.competition_name, row.event_name, row.final_group, row.crew_name, row.organization, row.rank].join("|")
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});
