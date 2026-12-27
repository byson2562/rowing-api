import Link from "next/link";

import { isAthleteRecord, organizationSlug, type ResultRecord } from "../../lib/results-data";
import * as rc from "./results-classes";

// 種目別の優勝クルー(Final A 1位)の表。大会ページの先頭とホームの最新大会で使う。

export type ChampionRow = {
  eventName: string;
  eventHref: string;
  winner: ResultRecord;
  prev?: ResultRecord;
  defended: boolean;
};

// 大会の行(sortForIndex 済み)から、種目の並びを保ったまま Final A の1位を取り出す
export function championRows(
  rows: ResultRecord[],
  competitionPath: string,
  prevWinners?: Map<string, ResultRecord> | null
): ChampionRow[] {
  const winners = new Map<string, ResultRecord>();
  rows.forEach((row) => {
    if (row.final_group === "Final A" && row.rank === 1 && !winners.has(row.event_name)) {
      winners.set(row.event_name, row);
    }
  });
  return [...winners.entries()].map(([eventName, winner]) => {
    const prev = prevWinners?.get(eventName);
    return {
      eventName,
      eventHref: `${competitionPath}/${encodeURIComponent(eventName)}`,
      winner,
      prev,
      defended: Boolean(prev && prev.organization === winner.organization)
    };
  });
}

// 個人種目は選手ページ+所属、クルー種目は団体ページへ
export function CrewCell({ row }: { row: ResultRecord }) {
  if (isAthleteRecord(row)) {
    return (
      <span className={rc.crewAthlete}>
        <Link href={`/athletes/${encodeURIComponent(row.crew_name)}`} className={rc.crewName}>
          {row.crew_name}
        </Link>
        <span className={rc.crewOrg}> · {row.organization}</span>
      </span>
    );
  }
  return (
    <Link href={`/organizations/${encodeURIComponent(organizationSlug(row.organization))}`} className={rc.crewName}>
      {row.crew_name}
    </Link>
  );
}

export function ChampionsTable({
  rows,
  caption,
  prevLabel
}: {
  rows: ChampionRow[];
  caption: string;
  // 前年の優勝の列を出すときの見出し(「前年の優勝団体」など)。省略すると列を出さない
  prevLabel?: string;
}) {
  return (
    <table className={rc.championsTable}>
      <caption className="sr-only">{caption}</caption>
      <thead className={rc.championsHead}>
        <tr>
          <th scope="col" className={rc.championsTh}>種目</th>
          <th scope="col" className={rc.championsTh}>優勝クルー</th>
          <th scope="col" className={rc.championsThTime}>タイム</th>
          {prevLabel ? (
            <th scope="col" className={rc.championsTh}>{prevLabel}</th>
          ) : null}
        </tr>
      </thead>
      <tbody className={rc.championsBody}>
        {rows.map((row) => (
          <tr key={row.eventName} className={rc.championsRow}>
            <th scope="row" className={rc.championsEvent}>
              <Link href={row.eventHref} className={rc.championsEventLink}>
                {row.eventName}
              </Link>
            </th>
            <td className={rc.championsCrew}>
              <CrewCell row={row.winner} />
            </td>
            <td className={rc.championsTime}>{row.winner.time_display}</td>
            {prevLabel ? (
              <td className={rc.championsPrev}>
                <span className="md:hidden">前年 </span>
                {row.prev ? row.prev.organization : "—"}
                {row.defended ? <span className={rc.championsDefended}>連覇</span> : null}
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
