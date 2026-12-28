import Link from "next/link";

import { crewMembersLabel, crewMembersOf } from "../../lib/crew-members";
import { crewLabel, type YearRaces } from "../../lib/organization-races";
import { isAthleteRecord, type ResultRecord } from "../../lib/results-core";
import * as rc from "./results-classes";

// この件数までは全部の年を開いておく(閉じても短くならないため)。超える団体は最新の年だけ開く
const OPEN_ALL_MAX = 20;

const MEDAL_LABELS = [
  ["gold", "優勝"],
  ["silver", "2位"],
  ["bronze", "3位"]
] as const;

// 太字は Final A の3位以内、青は優勝だけ。Final B は1着でも優勝ではないので目立たせない
function RankText({ row }: { row: ResultRecord }) {
  const label = `${row.rank}位`;
  if (row.final_group !== "Final A" || row.rank > 3) return <span>{label}</span>;
  return <strong className={row.rank === 1 ? rc.racesWins : undefined}>{label}</strong>;
}

function RaceRow({ row, competitionPath }: { row: ResultRecord; competitionPath: string }) {
  const crew = crewLabel(row);
  const members = crewMembersOf(row.year)[row.id];
  return (
    <tr>
      <td>
        <Link href={`${competitionPath}/${encodeURIComponent(row.event_name)}`}>
          {row.event_name}
        </Link>
        {crew ? (
          <span className={rc.racesCrew}>
            {isAthleteRecord(row) ? (
              <Link href={`/athletes/${encodeURIComponent(crew)}`}>
                {crew}
              </Link>
            ) : (
              crew
            )}
          </span>
        ) : null}
        {members ? <small>{crewMembersLabel(members)}</small> : null}
      </td>
      <td>
        {row.final_group}
        <RankText row={row} />
      </td>
      <td>{row.time_display}</td>
    </tr>
  );
}

// 団体ページの「出場したレース」。年ごとに開閉し、閉じたままでも優勝・2位・3位の数が読める
export function OrganizationRaces({ years }: { years: YearRaces[] }) {
  const openAll = years.reduce((sum, year) => sum + year.count, 0) <= OPEN_ALL_MAX;
  return (
    <div className={rc.racesYears}>
      {years.map((year, index) => (
        <details key={year.year} open={openAll || index === 0} className={rc.racesYear}>
          <summary className={rc.racesSummary}>
            <span className={rc.racesYearLabel}>{year.year}年</span>
            {MEDAL_LABELS.filter(([key]) => year[key] > 0).map(([key, label]) => (
              <span key={key} className={key === "gold" ? rc.racesWins : undefined}>
                {label}
                {year[key]}回
              </span>
            ))}
            <span className={rc.racesCount}>{year.count}レース</span>
          </summary>
          {year.competitions.map(({ competition, rows }) => {
            const competitionPath = `/results/${year.year}/${encodeURIComponent(competition)}`;
            return (
              <table key={competition} className={rc.racesTable}>
                <caption>
                  <Link href={competitionPath}>
                    {competition}
                  </Link>
                </caption>
                <thead className="sr-only">
                  <tr>
                    <th>種目・クルー</th>
                    <th>順位</th>
                    <th>タイム</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <RaceRow key={row.id} row={row} competitionPath={competitionPath} />
                  ))}
                </tbody>
              </table>
            );
          })}
        </details>
      ))}
    </div>
  );
}
