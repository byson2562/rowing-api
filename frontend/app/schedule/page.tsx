import type { Metadata } from "next";
import Link from "next/link";

import {
  formatDateRange,
  listDomesticSchedule,
  listInternationalSchedule,
  seasonInfo,
  type SeasonRow
} from "../../lib/schedule";
import { siteUrl } from "../../lib/site-url";
import { ogImages } from "../../lib/og-image";
import { FIXED_OG } from "../../lib/og-targets";

const info = seasonInfo();
const pageTitle = `ローイング（ボート）大会日程 ${info.season}年度`;
const description = `日本ローイング協会が発表している${info.season}年度のローイング（ボート）大会日程。全日本選手権、インカレ、全日本新人、全日本社会人、インターハイ、国スポなどの開催日と会場を一覧にしました。結果を収録している大会は、大会結果とガイド記事へ進めます。`;

export const metadata: Metadata = {
  title: `${pageTitle} | 全日本・インカレ・インターハイ・国スポの開催日と会場`,
  description,
  alternates: { canonical: "/schedule" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "/schedule",
    siteName: "レガッタナビ",
    title: `${pageTitle} | レガッタナビ`,
    description,
    images: ogImages(FIXED_OG.schedule)
  }
};

// 大会名と会場は長いので、表の既定(折り返さない)を外す
const wrapCell = "whitespace-normal";
// 後ろに添える通称・開催地は、途中で折り返さず一語として次の行へ送る
const suffix = "static-count whitespace-nowrap";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

// 狭い幅では td が flex(見出しと値の2要素)になる。値の中身が複数の要素に分かれると
// 左右へ離れてしまうので、どのセルも値を1つの span にまとめて返す
function EventName({ row }: { row: SeasonRow }) {
  return (
    <span>
      {row.name}
      {row.alias ? <span className={suffix}>{row.alias}</span> : null}
    </span>
  );
}

function Venue({ row }: { row: SeasonRow }) {
  if (!row.course) return <span>{row.area}</span>;
  return (
    <span>
      {row.course}
      <span className={suffix}>{row.area}</span>
    </span>
  );
}

function RelatedLinks({ row }: { row: SeasonRow }) {
  const links: React.ReactNode[] = [];
  if (row.resultsHref) {
    links.push(
      <Link key="results" href={row.resultsHref}>
        大会結果
      </Link>
    );
  }
  if (row.guide) {
    links.push(
      <Link key="guide" href={`/articles/${row.guide}`}>
        大会ガイド
      </Link>
    );
  }
  // 当サイトに行き先が無い大会は、主催者のページへ送る
  if (links.length === 0 && row.url) {
    links.push(
      <a key="official" href={row.url} target="_blank" rel="noopener noreferrer">
        公式ページ
      </a>
    );
  }
  if (links.length === 0) return <span aria-label="関連ページなし">–</span>;
  return (
    <span>
      {links.map((link, index) => (
        <span key={index}>
          {index > 0 ? " · " : null}
          {link}
        </span>
      ))}
    </span>
  );
}

export default async function SchedulePage() {
  const domestic = await listDomesticSchedule();
  const international = listInternationalSchedule();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "大会日程", item: `${siteUrl}/schedule` }
    ]
  };

  return (
    <main className="site-container static-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="breadcrumbs" aria-label="パンくずリスト">
        <Link href="/">ホーム</Link>
        <span aria-hidden="true">›</span>
        <span>大会日程</span>
      </nav>
      <header className="hero">
        <div>
          <h1>{pageTitle}</h1>
          <p className="subtitle">
            日本ローイング協会が発表している{info.season}年度の大会日程です。当サイトが結果を収録している大会は、大会結果とガイド記事へ進めます。
            {info.nextSeasonNote}
          </p>
        </div>
      </header>

      <section className="static-section">
        <h2>
          国内大会
          <span className="static-count">{domestic.length}大会</span>
        </h2>
        <div className="static-table-wrap">
          <table className="static-table is-rows">
            <caption className="static-table-caption">
              大会結果と大会ガイドは当サイトのページ、公式ページは主催者のページを開きます
            </caption>
            <thead>
              <tr>
                <th scope="col">日程</th>
                <th scope="col">大会</th>
                <th scope="col">会場</th>
                <th scope="col">関連ページ</th>
              </tr>
            </thead>
            <tbody>
              {domestic.map((row) => (
                <tr key={`${row.name}-${row.start}`}>
                  <td className="cell-sub">{formatDateRange(row.start, row.end)}</td>
                  <td className={`cell-main ${wrapCell}`}>
                    <EventName row={row} />
                  </td>
                  <td className={`cell-sub ${wrapCell}`}>
                    <Venue row={row} />
                  </td>
                  <td className="cell-sub">
                    <RelatedLinks row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="static-section">
        <h2>
          国際大会
          <span className="static-count">{international.length}大会</span>
        </h2>
        <div className="static-table-wrap">
          <table className="static-table is-rows">
            <thead>
              <tr>
                <th scope="col">日程</th>
                <th scope="col">大会</th>
                <th scope="col">開催地</th>
              </tr>
            </thead>
            <tbody>
              {international.map((row) => (
                <tr key={`${row.name}-${row.start}`}>
                  <td className="cell-sub">{formatDateRange(row.start, row.end)}</td>
                  <td className={`cell-main ${wrapCell}`}>
                    <EventName row={row} />
                  </td>
                  <td className={`cell-sub ${wrapCell}`}>
                    <Venue row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="static-cta">
        出典は日本ローイング協会の
        <a href={info.source} target="_blank" rel="noopener noreferrer">
          {info.season}年度大会日程
        </a>
        ({formatDate(info.updatedAt)}に確認)。日程と会場は変更されることがあるので、出場・観戦の前に主催者の発表を確認してください。
      </p>
      <p className="static-cta">
        当サイトが結果を収録しているのは、全日本選手権・全日本大学選手権(インカレ)・全日本新人選手権・全日本社会人選手権・全日本軽量級選手権と、2025年以降のインターハイです。過去の結果は
        <Link href="/results">年度別の大会結果一覧</Link>、競技のあらましは
        <Link href="/articles/what-is-rowing">ローイング（ボート）とは</Link>にあります。
      </p>
    </main>
  );
}
