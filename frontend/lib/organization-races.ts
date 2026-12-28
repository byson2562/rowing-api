// 団体ページの「出場したレース」。1団体の行を 年 → 大会 → レース にまとめる。
import { medalCounts, type YearMedals } from "./medals";
import { competitionsByRecency, type ResultRecord } from "./results-core";

export type CompetitionRaces = { competition: string; rows: ResultRecord[] };
export type YearRaces = YearMedals & { competitions: CompetitionRaces[] };

// 年と大会は新しい順。大会の中は Final A を先に、着順の良い順に並べる
export function racesByYear(rows: ResultRecord[]): YearRaces[] {
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => b - a);
  return years.map((year) => {
    const list = rows.filter((row) => row.year === year);
    const competitions = competitionsByRecency(list).map((competition) => ({
      competition,
      rows: list
        .filter((row) => row.competition_name === competition)
        .sort(
          (a, b) =>
            a.final_group.localeCompare(b.final_group) ||
            a.rank - b.rank ||
            a.event_name.localeCompare(b.event_name, "ja")
        )
    }));
    return { year, count: list.length, ...medalCounts(list), competitions };
  });
}

/** 団体名と違うクルー名(「早稲田大学A」、混成の相手、シングルスカルの選手名)だけを返す。同じなら null */
export function crewLabel(row: ResultRecord): string | null {
  return row.crew_name === row.organization ? null : row.crew_name;
}
