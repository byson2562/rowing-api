import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ORGANIZATION_TYPE_LABELS,
  canonicalOrganizationName,
  inferOrganizationType,
  isStudentOrganization,
  ledgerEntries,
  organizationType
} from "./organizations";
import { isPrefecture } from "./prefectures";
import type { ResultRecord } from "./results-core";

const dataRoot = join(__dirname, "..", "data");
type Index = { years: number[] };

function rowsOf(dir: string): ResultRecord[] {
  const index = JSON.parse(readFileSync(join(dataRoot, dir, "index.json"), "utf8")) as Index;
  return index.years.flatMap(
    (year) => JSON.parse(readFileSync(join(dataRoot, dir, `${year}.json`), "utf8")) as ResultRecord[]
  );
}

const organizationsInData = new Set([...rowsOf("results"), ...rowsOf("interhigh")].map((row) => row.organization));

describe("団体の台帳(data/organizations.json)", () => {
  it("種類はすべて決まった値", () => {
    ledgerEntries().forEach(([, entry]) => expect(Object.keys(ORGANIZATION_TYPE_LABELS)).toContain(entry.type));
  });

  it("都道府県は正しい名前で、高校にはすべて付いている", () => {
    ledgerEntries().forEach(([name, entry]) => {
      if (entry.prefecture !== undefined) expect(isPrefecture(entry.prefecture), name).toBe(true);
    });
    const missing = ledgerEntries().filter(([, entry]) => entry.type === "high_school" && !entry.prefecture);
    expect(missing.map(([name]) => name)).toEqual([]);
  });

  // 「台帳の団体がすべてデータにある」は検査しない。デプロイ前にテストが走るので、JARA 側の訂正で
  // 団体名が消えただけで大会期間中の結果の公開が止まる。使われない台帳の行は害が無い

  it("別表記はデータにも台帳の見出しにも無く、重複もしない", () => {
    const names = new Set(ledgerEntries().map(([name]) => name));
    const aliases = ledgerEntries().flatMap(([, entry]) => entry.aliases ?? []);
    expect(aliases.filter((alias) => organizationsInData.has(alias))).toEqual([]);
    expect(aliases.filter((alias) => names.has(alias))).toEqual([]);
    expect(new Set(aliases).size).toBe(aliases.length);
  });
});

describe("団体の種類", () => {
  it("台帳に無い団体は名前から推測する", () => {
    expect(inferOrganizationType("◯◯大学")).toBe("university");
    expect(inferOrganizationType("◯◯高校")).toBe("high_school");
    expect(inferOrganizationType("熊本学園大学付属中高")).toBe("high_school");
    expect(inferOrganizationType("岐阜選抜")).toBe("prefecture_team");
    expect(inferOrganizationType("一橋大・東京大混成")).toBe("mixed");
    expect(inferOrganizationType("◯◯RC")).toBe("company_club");
  });

  it("台帳の種類が推測より優先される", () => {
    expect(organizationType("熊本学園大学")).toBe("university");
    expect(organizationType("三重選抜")).toBe("prefecture_team");
  });

  it("学生かどうか(検索の学生/社会人)", () => {
    expect(isStudentOrganization("早稲田大学")).toBe(true);
    expect(isStudentOrganization("美方高校")).toBe(true);
    expect(isStudentOrganization("NTT東日本")).toBe(false);
    expect(isStudentOrganization("三重選抜")).toBe(false);
    expect(isStudentOrganization("一橋大・東京大混成")).toBe(true);
  });

  it("台帳に無い名前はそのまま返す", () => {
    expect(canonicalOrganizationName("早稲田大学")).toBe("早稲田大学");
    expect(canonicalOrganizationName("存在しない団体")).toBe("存在しない団体");
  });
});
