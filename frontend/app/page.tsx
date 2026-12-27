import type { Metadata } from "next";
import Link from "next/link";

import LegacySearchRedirect from "../components/home/legacy-search-redirect";
import { ChampionsTable, championRows } from "../components/results/champions-table";
import { MedalBars } from "../components/results/medal-figures";
import * as rc from "../components/results/results-classes";
import { articles } from "../lib/articles";
import { topGoldOrganizations } from "../lib/medals";
import { splitCompetitionName } from "../lib/results-core";
import {
  allResults,
  availableYears,
  competitionsByRecency,
  getDatasetSummary,
  getFilteredResults,
  listAthleteResults,
  listOrganizations,
  listRecordEventNames,
  sortForIndex
} from "../lib/results-data";
import { featuredCompetition, formatDateRange, latestFinishedCompetition } from "../lib/schedule";
import { siteUrl } from "../lib/site-url";
import { ogImages } from "../lib/og-image";

export const metadata: Metadata = {
  // ルートセグメントでは layout の title.template が適用されないため、接尾辞まで明示する
  title: "ローイング大会結果・記録データベース | レガッタナビ",
  description:
    "全日本選手権・全日本大学選手権など日本の主要ローイング（ボート）大会の最新結果と歴代記録。年度・大会・種目・団体での検索、記録の推移まで確認できます。",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    title: "ローイング大会結果・記録データベース | レガッタナビ",
    description:
      "全日本選手権・全日本大学選手権など日本の主要ローイング（ボート）大会の最新結果と歴代記録。年度・大会・種目・団体での検索、記録の推移まで確認できます。",
    url: "/",
    images: ogImages()
  }
};

// ---- ホームのクラス(docs/design-rules.md §6: ホームの値はこのファイル冒頭に置く) ----
// データベースが主役: 見出しの直下に最新の大会の優勝クルー、その下にデータの入口。記事は下の一覧に題名と日付だけ並べる。
// 箱を作らず、区切りは罫線(日経ビジュアルデータ寄り)。
const pageTitle = "m-0 text-[24px] font-bold leading-[1.4] text-rn-text [text-wrap:balance] max-[640px]:text-[22px]";
const datasetMeta = "mt-2 mb-0 text-[13px] leading-[1.6] text-rn-meta [font-variant-numeric:tabular-nums]";
const textLink = "text-rn-text underline hover:no-underline";
// スマホでも押せる高さ(40px)を確保した1行リンク
const searchHint = "mb-0 mt-2 text-[14px] leading-[1.6] text-rn-meta";
const searchHintLink = `${textLink} inline-flex min-h-10 items-center`;
// 「次の大会」の帯。箱にせず、上下のヘアラインで区切る1行(docs/design-rules.md §6「次の大会」)
const nextStrip =
  "mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1.5 border-t border-rn-border-strong py-3.5 text-[14px] leading-[1.6]";
const nextLabel = "shrink-0 font-bold text-rn-text";
const nextName = "font-medium text-rn-text";
const nextMeta = "text-rn-meta [font-variant-numeric:tabular-nums]";
const nextLink = "text-rn-text underline hover:no-underline";
// データの入口。PC 4列・それ以下 2列(スマホで縦に長くしないため、1列に積まない)。
// 入口と下の一覧は同じ4分割の格子に載せる(一覧は2列で、右の列の左端が入口の3つ目とそろう)。
// 列の間は gap でなく各項目の右余白(40px)で取り、入口の下罫線を1本につなぐ
const dataIndex = "m-0 grid list-none grid-cols-2 border-t border-rn-border-strong p-0 lg:grid-cols-4";
const dataItem = "border-b border-rn-border";
const dataLink = "flex min-h-10 flex-col gap-1 py-4 pr-10 text-rn-text no-underline hover:underline max-[640px]:py-3 max-[640px]:pr-3";
const dataName = "text-[18px] font-bold leading-[1.5]";
const dataMeta = "text-[13px] leading-[1.6] text-rn-meta [font-variant-numeric:tabular-nums]";
// 最新の大会の種目別の優勝クルー。ホームで「何のサイトか」を中身で見せる
// 入口と同じ4分割の格子に載せ、表は3つ分、通算の優勝回数の図は4つ目の幅にそろえる
const latestGrid = "mt-8 grid grid-cols-1 gap-y-12 lg:grid-cols-4";
const latestBody = "max-w-[800px] lg:col-span-3 lg:pr-10";
// スマホは 優勝クルー → 入口 → 図 の順に積む。PC は図を優勝クルーの右(1段目)に置き、入口を2段目に全幅で敷く
const dataBlock = "lg:col-span-4 lg:row-start-2";
const goldsFigure = "m-0 max-w-[800px] lg:col-start-4 lg:row-start-1";
const goldsGroups = "grid grid-cols-1 gap-x-10 gap-y-6 sm:max-lg:grid-cols-2";
const latestEyebrow = "m-0 text-[13px] leading-[1.6] text-rn-meta [font-variant-numeric:tabular-nums]";
const latestTitle = "mt-1 mb-4 text-[24px] font-bold leading-[1.45] text-rn-text max-[640px]:text-[20px]";
const latestTitleLink = "text-rn-text no-underline hover:underline";
// 大会名は「第67回」と本体の間でだけ折り返す(スマホで「新人ロ/ーイング」と切れないように)
const noBreak = "inline-block";

function editionParts(name: string): string[] {
  const match = name.match(/^(第\d+回)(.+)$/);
  return match ? [match[1], match[2]] : [name];
}
const latestMore = "mt-3 mb-0 text-[14px] leading-[1.6]";
const latestMoreLink = "inline-flex min-h-10 items-center text-rn-text underline hover:no-underline";
// 一覧は PC 2列・それ以下 1列。左の列だけ右余白を取り、右の列は版面の右端まで罫線を引く
const listColumns = "mt-14 grid grid-cols-1 gap-y-10 lg:grid-cols-2";
const listColumnLeft = "lg:pr-10";
// 見出しの行。右端に一覧へのリンクを置く(行として並べると項目の1つに見えるため)
const listHead = "flex items-baseline justify-between gap-4";
const listHeading = "m-0 text-[18px] font-bold leading-[1.5] text-rn-text";
const listMore = `${textLink} inline-flex min-h-10 shrink-0 items-center text-[13px] leading-[1.6]`;
const list = "m-0 list-none p-0";
// PC・タブレットは題名の右に日付や件数。スマホは題名が折り返して右の値とぶつかるので、題名の下に積む(入口と同じ形)
const listItem =
  "flex items-baseline justify-between gap-4 border-b border-rn-border py-3.5 max-[640px]:flex-col max-[640px]:items-start max-[640px]:gap-0.5";
const listLink = "text-[15px] leading-[1.6] text-rn-text no-underline hover:underline";
// 併催の大会名に添える「ほか◯大会」
const listNote = "ml-2 whitespace-nowrap text-[13px] text-rn-meta [font-variant-numeric:tabular-nums]";
const listMeta = "shrink-0 text-[13px] leading-[1.6] text-rn-meta [font-variant-numeric:tabular-nums]";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}.${m}.${d}`;
}

// 記事タイトル「主題 | 補足」の主題だけをカードの見出しにする
function articleHeadline(title: string): string {
  return title.split("|")[0].trim();
}

// 最近収録した大会(新しい順に4件)と、その収録件数。件数は「新しい記事」の本数とそろえる
async function buildRecentCompetitions(limit = 4) {
  const items: { year: number; competition: string; count: number }[] = [];
  for (const year of availableYears()) {
    const rows = await getFilteredResults({ year: String(year) }, { includeShortCourse: true });
    for (const competition of competitionsByRecency(rows)) {
      items.push({ year, competition, count: rows.filter((row) => row.competition_name === competition).length });
      if (items.length >= limit) return items;
    }
  }
  return items;
}

export default async function HomePage() {
  const summary = getDatasetSummary();
  const featured = await featuredCompetition();
  const competitionCount = new Set((await allResults(undefined, { includeShortCourse: true })).map((row) => `${row.year}|${row.competition_name}`)).size;
  const recent = await buildRecentCompetitions();
  const latest = await latestFinishedCompetition();
  const latestPath = latest ? `/results/${latest.year}/${encodeURIComponent(latest.competition)}` : "";
  const latestChampions = latest
    ? championRows(
        sortForIndex(await getFilteredResults({ year: String(latest.year), competition: latest.competition })),
        latestPath
      )
    : [];
  const [recordEvents, organizations, athleteRows] = await Promise.all([
    listRecordEventNames(),
    listOrganizations(),
    listAthleteResults()
  ]);
  const athleteCount = new Set(athleteRows.map((row) => row.crew_name)).size;

  // 通算の優勝回数(2000m の大会)。団体どうしの比較は男女で分ける
  const standardRows = await allResults();
  const goldRankings = ["男子", "女子"].map((sex) => ({
    sex,
    rows: topGoldOrganizations(standardRows.filter((row) => row.event_name.includes(sex)), 5)
  }));
  const goldMax = Math.max(...goldRankings.flatMap((group) => group.rows.map((row) => row.gold)));

  const dataEntries = [
    { href: "/results", name: "大会結果", meta: `${summary.minYear}〜${summary.maxYear}年・${competitionCount}大会` },
    { href: "/records", name: "歴代記録", meta: `${recordEvents.length}種目の最速タイム` },
    { href: "/organizations", name: "団体別", meta: `${organizations.length}団体の成績` },
    { href: "/athletes", name: "選手別", meta: `シングルスカルの${athleteCount}名` }
  ];

  // 記事は更新日(無ければ公開日)の新しい順に4本
  const latestArticles = [...articles]
    .sort((a, b) => {
      const da = a.updatedAt ?? a.publishedAt;
      const db = b.updatedAt ?? b.publishedAt;
      if (da !== db) return da < db ? 1 : -1;
      return a.publishedAt < b.publishedAt ? 1 : -1;
    })
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "レガッタナビ",
        url: siteUrl,
        inLanguage: "ja",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/search?q={search_term_string}`
          },
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "Dataset",
        name: "レガッタナビ ローイング記録データセット",
        description:
          "全日本ローイング選手権・全日本大学選手権・全日本新人選手権・全日本軽量級選手権・全日本社会人選手権など、日本ローイング協会が主催する全日本級大会のボート・ローイング大会結果を、2009年以降にわたり年度・大会・種目・団体で検索・比較・可視化できるデータセットです。",
        url: siteUrl,
        keywords: ["ローイング", "ボート", "大会結果", "レース記録", "日本ローイング協会"],
        isAccessibleForFree: true,
        license: `${siteUrl}/privacy`,
        creator: {
          "@type": "Organization",
          name: "レガッタナビ",
          logo: `${siteUrl}/og.svg`
        }
      }
    ]
  };

  const competitionStrip = featured ? (
    <aside className={nextStrip} aria-label="次の大会">
      <span className={nextLabel}>
        {featured.status === "ongoing" ? "開催中" : featured.status === "awaiting_results" ? "結果を収録中" : "次の大会"}
      </span>
      <span className={nextName}>{featured.competition.name}</span>
      <span className={nextMeta}>
        {formatDateRange(featured.competition.start, featured.competition.end)} · {featured.competition.venue}
      </span>
      {featured.status === "awaiting_results" ? (
        <span className={nextMeta}>結果は公式発表のあと、収録でき次第ここに出します</span>
      ) : featured.competition.guide ? (
        <Link href={`/articles/${featured.competition.guide}`} className={nextLink}>
          大会の見かた
        </Link>
      ) : (
        <a href={featured.competition.url} target="_blank" rel="noopener noreferrer" className={nextLink}>
          日本ローイング協会の大会ページ
        </a>
      )}
    </aside>
  ) : null;
  // 開催中・結果待ちの大会は、いま知りたい情報なので優勝クルーより上に出す。先の大会は下でよい
  const stripFirst = featured !== null && (featured.status === "ongoing" || featured.status === "awaiting_results");

  return (
    <main className="site-container">
      <LegacySearchRedirect />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <h1 className={pageTitle}>ローイング（ボート）の大会結果と記録のデータベース</h1>
      <p className={datasetMeta}>
        {/* 年の範囲と大会数は、すぐ下の「大会結果」の入口に出している */}
        {summary.totalCount.toLocaleString()}件のFinal A・Bを収録 ·{" "}
        <Link href="/about" className={`${textLink} whitespace-nowrap`}>
          収録データについて
        </Link>
      </p>

      {stripFirst ? competitionStrip : null}

      <div className={latestGrid}>
        {latest && latestChampions.length > 0 ? (
          <section className={latestBody} aria-labelledby="latest-champions">
            <p className={latestEyebrow}>
              <span className="max-[640px]:block">最新の大会の優勝クルー</span>
              <span className="max-[640px]:hidden"> · </span>
              {latest.year}年{formatDateRange(latest.scheduled.start, latest.scheduled.end)} ·{" "}
              {latest.scheduled.venue}
            </p>
            <h2 id="latest-champions" className={latestTitle}>
              <Link href={latestPath} className={latestTitleLink}>
                {editionParts(splitCompetitionName(latest.competition).main).map((part) => (
                  <span key={part} className={noBreak}>
                    {part}
                  </span>
                ))}
              </Link>
            </h2>
            <ChampionsTable rows={latestChampions} caption={`${latest.year}年 ${latest.competition} 種目別の優勝クルー`} />
            <p className={latestMore}>
              <Link href={latestPath} className={latestMoreLink}>
                全種目の着順を見る
              </Link>
            </p>
          </section>
        ) : null}
        <div className={dataBlock}>
          <nav aria-label="データの一覧">
            <ul className={dataIndex}>
              {dataEntries.map((entry) => (
                <li key={entry.href} className={dataItem}>
                  <Link href={entry.href} className={dataLink}>
                    <span className={dataName}>{entry.name}</span>
                    <span className={dataMeta}>{entry.meta}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className={searchHint}>
            条件を組み合わせて探すときは
            <Link href="/search" className={searchHintLink}>
              記録検索
            </Link>
            へ
          </p>
        </div>
        <figure className={goldsFigure}>
          <figcaption>
            <span className={`block ${rc.figureTitle}`}>通算の優勝回数</span>
            <span className={`block ${rc.figureSub}`}>
              {summary.minYear}〜{summary.maxYear}年の全日本級の大会
            </span>
          </figcaption>
          <div className={goldsGroups}>
            {goldRankings.map((group) => (
              <div key={group.sex}>
                <p className={rc.medalGroupTitle}>{group.sex}</p>
                <MedalBars rows={group.rows} max={goldMax} goldOnly />
              </div>
            ))}
          </div>
          <p className={rc.figureNote}>名前の変わった団体は、当時の名前ごとに数えた。</p>
        </figure>
      </div>

      {stripFirst ? null : competitionStrip}

      <div className={listColumns}>
        <section className={listColumnLeft}>
          <div className={listHead}>
            <h2 className={listHeading}>最近収録した大会</h2>
            <Link href="/results" className={listMore} aria-label="大会結果の一覧">
              一覧
            </Link>
          </div>
          <ul className={list}>
            {recent.map(({ year, competition, count }) => {
              // 併催の大会名は長いので、先頭の大会名に「ほか◯大会」を添える(正式名は title に残す)
              const { main, coHosted } = splitCompetitionName(competition);
              return (
                <li key={`${year}-${competition}`} className={listItem}>
                  <Link
                    href={`/results/${year}/${encodeURIComponent(competition)}`}
                    className={listLink}
                    title={coHosted.length > 0 ? competition : undefined}
                  >
                    {main}
                    {coHosted.length > 0 ? <span className={listNote}>ほか{coHosted.length}大会</span> : null}
                  </Link>
                  <span className={listMeta}>
                    {year} · {count}件
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        {latestArticles.length > 0 ? (
          <section>
            <div className={listHead}>
              <h2 className={listHeading}>新しい記事</h2>
              <Link href="/articles" className={listMore} aria-label="記事の一覧">
                一覧
              </Link>
            </div>
            <ul className={list}>
              {latestArticles.map((article) => (
                <li key={article.slug} className={listItem}>
                  <Link href={`/articles/${article.slug}`} className={listLink}>
                    {articleHeadline(article.title)}
                  </Link>
                  <span className={listMeta}>
                    <time dateTime={article.updatedAt ?? article.publishedAt}>
                      {formatDate(article.updatedAt ?? article.publishedAt)}
                    </time>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
