import Link from "next/link";

import type { OrganizationMedals, YearMedals } from "../../lib/medals";
import { organizationSlug } from "../../lib/results-core";
import * as rc from "./results-classes";

// メダル数の図。青=優勝、灰青=2〜3位(docs/design-rules.md §6「図」)。サーバーで静的に描く。

export function MedalLegend() {
  return (
    <p className={rc.medalLegend}>
      <span className={rc.medalLegendItem}>
        <span className={`${rc.medalLegendSwatch} bg-rn-primary`} aria-hidden="true" />
        優勝
      </span>
      <span className={rc.medalLegendItem}>
        <span className={`${rc.medalLegendSwatch} bg-rn-primary-soft`} aria-hidden="true" />
        2〜3位
      </span>
    </p>
  );
}

// 団体ごとの横棒。1行 = 団体名+数 / 棒。数は優勝(棒の青い部分)と総数(棒全体の長さ)。max は棒が端まで届く数(物差しの決め方は docs/design-rules.md §6「図」)。
// goldOnly は優勝回数だけの図(2〜3位を出さない)
export function MedalBars({ rows, max, goldOnly = false }: { rows: OrganizationMedals[]; max: number; goldOnly?: boolean }) {
  return (
    <ul className={rc.medalBars}>
      {rows.map((row) => (
        <li key={row.organization}>
          <span className={rc.medalBarHead}>
            <Link href={`/organizations/${encodeURIComponent(organizationSlug(row.organization))}`} className={rc.medalBarLink}>
              {row.organization}
            </Link>
            <span className={rc.medalBarValue}>
              {goldOnly ? (
                <b className="font-bold text-rn-text">{row.gold}回</b>
              ) : (
                <>
                  {row.gold > 0 ? <b className="font-bold text-rn-text">優勝{row.gold}</b> : null}
                  <span>総数{row.gold + row.others}</span>
                </>
              )}
            </span>
          </span>
          <span className={rc.medalBarTrack} aria-hidden="true">
            <span className="h-full bg-rn-primary" style={{ width: `${(row.gold / max) * 100}%` }} />
            {goldOnly ? null : (
              <span className="h-full bg-rn-primary-soft" style={{ width: `${(row.others / max) * 100}%` }} />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

// 年ごとの積み上げ縦棒。左が古い年。数字は下の表にあるので、棒の上には合計だけ添える
const YEAR_CHART_HEIGHT = 140;

export function MedalYears({ years, label }: { years: YearMedals[]; label: string }) {
  const total = (year: YearMedals) => year.gold + year.silver + year.bronze;
  const max = Math.max(...years.map(total));
  // メダルが少ない団体の棒が太い塊にならないよう、1個の高さに上限を置く
  const unit = Math.min(24, YEAR_CHART_HEIGHT / max);
  const summary = years
    .filter((year) => total(year) > 0)
    .map((year) => `${year.year}年 優勝${year.gold}・2〜3位${year.silver + year.bronze}`)
    .join("、");

  return (
    <div className="mt-5" role="img" aria-label={`${label}。${summary}`}>
      <div className={rc.medalYearsGrid} aria-hidden="true">
        {years.map((year) => (
          <div key={year.year} className={rc.medalYearsColumn}>
            {total(year) > 0 ? <span className={rc.medalYearsTotal}>{total(year)}</span> : null}
            <span className="block bg-rn-primary-soft" style={{ height: (year.silver + year.bronze) * unit }} />
            <span className="block bg-rn-primary" style={{ height: year.gold * unit }} />
          </div>
        ))}
      </div>
      <div className={rc.medalYearsAxis} aria-hidden="true">
        {years.map((year, index) => (
          // スマホは幅が足りないので、最新年から1つおきに出す
          <span key={year.year} className={(years.length - 1 - index) % 2 === 1 ? "max-[640px]:invisible" : undefined}>
            {`\u2019${String(year.year).slice(2)}`}
          </span>
        ))}
      </div>
    </div>
  );
}
