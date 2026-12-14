// インターハイ(全日本高等学校選手権競漕大会)の結果の読み込み。仕様は docs/interhigh-spec.md。
//
// JARA の大会(data/results)とファイルを分けているのは、JARA の取り込み(scripts/jara/update_results.rb)が
// 年ファイルを丸ごと持ち、JARA に無い行を「削除」とみなして止まるため。2つを1つの一覧にするのは results-data.ts。
// ここの switch は scripts/jara/validate_results.rb が数える results-data.ts の `case YYYY:` と混ざらないよう別ファイルにした。

import interhighIndex from "../data/interhigh/index.json";

import type { ResultRecord } from "./results-core";

type InterhighIndex = { years: number[]; total_count: number };

const INTERHIGH_INDEX = interhighIndex as InterhighIndex;

/** インターハイの行の id はこの値から振る(JARA 側の id と重ならないように) */
export const INTERHIGH_ID_BASE = 1_000_000;

export function interhighYears(): number[] {
  return [...INTERHIGH_INDEX.years];
}

export function interhighTotalCount(): number {
  return INTERHIGH_INDEX.total_count ?? 0;
}

// 年を定数で書くのはバンドラに分割点を静的に教えるため(results-data.ts の importYear と同じ)。
// 年を足したら case も足す(lib/interhigh-loader.test.ts が index.json と突き合わせる)
export async function importInterhighYear(year: number): Promise<ResultRecord[]> {
  switch (year) {
    case 2025:
      return (await import("../data/interhigh/2025.json")).default as ResultRecord[];
    case 2026:
      return (await import("../data/interhigh/2026.json")).default as ResultRecord[];
    default:
      return [];
  }
}
