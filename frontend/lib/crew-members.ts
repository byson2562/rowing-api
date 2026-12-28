// クルーの漕手(シートと氏名)。協会の結果ページに載っている2022年以降だけがある。
//
// 結果の JSON(data/results)は検索ページがブラウザで読むので、重くしないよう data/crews に分けている。
// 取り込みは scripts/jara/update_results.rb。ビルド時にだけ読むので、クライアントのコンポーネントから import しない。
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** [シート, 氏名]。シートは S=ストローク、7〜2、B=バウ、C=コックス */
export type CrewMember = [seat: string, name: string];
export type CrewMembers = Record<string, CrewMember[]>;

const yearCache = new Map<number, CrewMembers>();

/** 結果の行の id → 漕手。氏名の無い年は空 */
export function crewMembersOf(year: number): CrewMembers {
  let crews = yearCache.get(year);
  if (!crews) {
    const path = join(process.cwd(), "data", "crews", `${year}.json`);
    crews = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as CrewMembers) : {};
    yearCache.set(year, crews);
  }
  return crews;
}

/** 「S 山田 太郎、B 鈴木 一郎」。1人の途中で折り返さないよう、空白は改行しない空白にする(CSS の keep-all と組で使う) */
export function crewMembersLabel(members: CrewMember[]): string {
  return members.map(([seat, name]) => `${seat} ${name}`.replace(/ /g, "\u00a0")).join("、");
}

export const SEAT_NOTE = "漕手の氏名は2022年以降。Sはストローク、Bはバウ、Cはコックス。";
