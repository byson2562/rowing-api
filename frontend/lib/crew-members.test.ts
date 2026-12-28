import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { crewMembersLabel, crewMembersOf } from "./crew-members";
import { isAthleteRecord, type ResultRecord } from "./results-core";

describe("crewMembersLabel", () => {
  it("1人の中は改行しない空白でつなぐ", () => {
    expect(crewMembersLabel([["S", "山田 太郎"], ["B", "鈴木 一郎"]])).toBe("S\u00a0山田\u00a0太郎、B\u00a0鈴木\u00a0一郎");
  });
});

describe("data/crews", () => {
  const years = readdirSync("data/crews").map((file) => Number(file.replace(".json", "")));

  it("氏名の無い年は空", () => {
    expect(crewMembersOf(2010)).toEqual({});
  });

  it.each(years)("%i年: 結果の行に対応し、人数が艇の種類と合う", (year) => {
    const rows = JSON.parse(readFileSync(`data/results/${year}.json`, "utf8")) as ResultRecord[];
    const byId = new Map(rows.map((row) => [String(row.id), row]));
    const wrong = Object.entries(crewMembersOf(year)).filter(([id, members]) => {
      const row = byId.get(id);
      return !row || isAthleteRecord(row) || members.length !== crewSize(row.event_name);
    });
    expect(wrong).toEqual([]);
  });
});

function crewSize(event: string): number {
  if (event.includes("エイト")) return 9;
  if (event.includes("舵手つき")) return 5;
  if (/フォア|クォドルプル/.test(event)) return 4;
  return 2;
}
