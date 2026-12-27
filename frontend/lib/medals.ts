// メダル数(Final A の1〜3位)の集計。団体ページ・大会ページ・ホームの図と表で使う。
import type { ResultRecord } from "./results-core";

export type MedalCounts = { gold: number; silver: number; bronze: number };
export type YearMedals = MedalCounts & { year: number; count: number };
export type OrganizationMedals = { organization: string; gold: number; others: number };

export function medalCounts(rows: ResultRecord[]): MedalCounts {
  const finalA = rows.filter((row) => row.final_group === "Final A");
  return {
    gold: finalA.filter((row) => row.rank === 1).length,
    silver: finalA.filter((row) => row.rank === 2).length,
    bronze: finalA.filter((row) => row.rank === 3).length
  };
}

// 渡した年をすべて返す(記録の無い年も 0 で残し、図の横軸を飛ばさない)
export function medalsByYear(rows: ResultRecord[], years: number[]): YearMedals[] {
  return years.map((year) => {
    const list = rows.filter((row) => row.year === year);
    return { year, count: list.length, ...medalCounts(list) };
  });
}

// 団体別のメダル数を、優勝数 → 2〜3位の数の順に並べる
export function organizationMedals(rows: ResultRecord[]): OrganizationMedals[] {
  const byOrganization = new Map<string, OrganizationMedals>();
  rows
    .filter((row) => row.final_group === "Final A" && row.rank <= 3)
    .forEach((row) => {
      const entry = byOrganization.get(row.organization) ?? { organization: row.organization, gold: 0, others: 0 };
      if (row.rank === 1) entry.gold += 1;
      else entry.others += 1;
      byOrganization.set(row.organization, entry);
    });
  return [...byOrganization.values()].sort(
    (a, b) => b.gold - a.gold || b.others - a.others || a.organization.localeCompare(b.organization, "ja")
  );
}

// 優勝回数の上位。limit 番目と同じ回数の団体は、名前順で落とさず全部残す
export function topGoldOrganizations(rows: ResultRecord[], limit: number): OrganizationMedals[] {
  const ranking = organizationMedals(rows).filter((entry) => entry.gold > 0);
  const cut = ranking[limit - 1]?.gold ?? 0;
  return ranking.filter((entry) => entry.gold >= cut);
}

// 優勝回数の上位 limit 団体と、limit 番目と同じ回数なのに入らなかった団体の数。
// 絞り込みによっては1回ずつの団体が大勢並ぶので、全部は残さず数だけ添える
export function rankWinners(rows: ResultRecord[], limit: number): { top: OrganizationMedals[]; tied: number } {
  const ranking = organizationMedals(rows).filter((entry) => entry.gold > 0);
  const last = ranking[limit - 1];
  return {
    top: ranking.slice(0, limit),
    tied: last ? ranking.slice(limit).filter((entry) => entry.gold === last.gold).length : 0
  };
}
