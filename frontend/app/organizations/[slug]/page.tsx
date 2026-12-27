import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ShareXLink } from "../../components/share-x-link";
import { MedalLegend, MedalYears } from "../../../components/results/medal-figures";
import * as rc from "../../../components/results/results-classes";
import { medalCounts, medalsByYear } from "../../../lib/medals";
import {
  availableYears,
  findOrganizationBySlug,
  getFilteredResults,
  hasRecordPage,
  isAthleteRecord,
  isStandardDistance,
  listOrganizations,
  organizationSlug,
  type ResultRecord
} from "../../../lib/results-data";
import { ORGANIZATION_TYPE_LABELS, organizationPrefecture, organizationType } from "../../../lib/organizations";
import { siteUrl } from "../../../lib/site-url";
import { ogImageUrl } from "../../../lib/og-image";
import { organizationOg } from "../../../lib/og-targets";

type Params = { slug: string };

// 完全静的サイト(output: export)なので generateStaticParams の一覧だけを生成し、それ以外は 404
export const dynamicParams = false;

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateStaticParams(): Promise<Params[]> {
  const organizations = await listOrganizations();
  return organizations.map((name) => ({ slug: organizationSlug(name) }));
}

export async function generateMetadata(props: { params: Promise<Params> }): Promise<Metadata> {
  const params = await props.params;
  const organization = await findOrganizationBySlug(decodeSlug(params.slug));
  if (!organization) return {};

  const rows = await getFilteredResults({ organization }, { includeShortCourse: true });
  const medals = medalCounts(rows);
  const path = `/organizations/${encodeURIComponent(organizationSlug(organization))}`;
  const title = `${organization}のローイング（ボート）記録`;
  const description = `${organization}のローイング（ボート）大会成績。通算${rows.length}件の記録、優勝${medals.gold}回・2位${medals.silver}回・3位${medals.bronze}回。${rows.some((row) => !isStandardDistance(row)) ? "インターハイの成績" : "種目別ベストタイムと年度別戦績"}を掲載しています。`;
  const ogImage = ogImageUrl(organizationOg(organization, medals.gold, rows.length));

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ja_JP",
      url: path,
      siteName: "レガッタナビ",
      title: `${title} | レガッタナビ`,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }]
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | レガッタナビ`,
      description,
      images: [ogImage]
    }
  };
}

export default async function OrganizationPage(props: { params: Promise<Params> }) {
  const params = await props.params;
  const organization = await findOrganizationBySlug(decodeSlug(params.slug));
  if (!organization) notFound();

  const rows = await getFilteredResults({ organization }, { includeShortCourse: true });
  if (rows.length === 0) notFound();

  const medals = medalCounts(rows);
  const path = `/organizations/${encodeURIComponent(organizationSlug(organization))}`;

  const prefecture = organizationPrefecture(organization);
  const attributes = [ORGANIZATION_TYPE_LABELS[organizationType(organization)], ...(prefecture ? [prefecture] : [])];

  // インターハイ(1000m)は全日本級の大会(2000m)と欄を分ける。ベストタイムも距離の違う行を比べない
  const standardRows = rows.filter(isStandardDistance);
  const interhighRows = rows
    .filter((row) => !isStandardDistance(row))
    .sort((a, b) => b.year - a.year || a.rank - b.rank || a.event_name.localeCompare(b.event_name, "ja"));
  const hasBoth = standardRows.length > 0 && interhighRows.length > 0;

  // 種目別ベストタイム（決勝グループを問わず最速の1件）
  const bestByEvent = new Map<string, ResultRecord>();
  standardRows.forEach((row) => {
    const current = bestByEvent.get(row.event_name);
    if (!current || row.time_seconds < current.time_seconds) {
      bestByEvent.set(row.event_name, row);
    }
  });
  const bestRows = Array.from(bestByEvent.values()).sort((a, b) =>
    a.event_name.localeCompare(b.event_name, "ja")
  );

  // 年度別戦績。図は収録している全年を古い順に、表は記録のある年だけを新しい順に並べる
  const medalYears = medalsByYear(standardRows, [...availableYears()].sort((a, b) => a - b));
  const yearSummaries = medalYears.filter((year) => year.count > 0).reverse();
  // メダルを取った年が1年だけなら、図にしても棒が1本立つだけなので出さない
  const showMedalYears = medalYears.filter((year) => year.gold + year.silver + year.bronze > 0).length >= 2;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "団体別成績", item: `${siteUrl}/organizations` },
          { "@type": "ListItem", position: 3, name: organization, item: `${siteUrl}${path}` }
        ]
      },
      {
        "@type": "SportsOrganization",
        name: organization,
        sport: "Rowing",
        url: `${siteUrl}${path}`
      }
    ]
  };

  return (
    <main className="site-container static-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="breadcrumbs" aria-label="パンくずリスト">
        <Link href="/">ホーム</Link>
        <span aria-hidden="true">›</span>
        <Link href="/organizations">団体別成績</Link>
        <span aria-hidden="true">›</span>
        <span>{organization}</span>
      </nav>
      <header className="hero">
        <div>
          <p className={rc.eyebrowHero}>団体 · {attributes.join(" · ")}</p>
          <h1>{organization}のローイング（ボート）記録</h1>
          <p className="subtitle">
            {organization}のローイング（ボート・漕艇）大会記録を通算{rows.length.toLocaleString()}件収録しています。
          </p>
          <ShareXLink
            text={`${organization}のローイング成績（優勝${medals.gold}回・通算${rows.length}件） | レガッタナビ`}
            path={path}
            hashtags={["ローイング", "ボート"]}
          />
        </div>
      </header>

      <dl className={rc.statsDl4} aria-label="通算成績">
        <div className={rc.statsItem4}>
          <dt className={rc.statsKey}>優勝</dt>
          <dd className={rc.statsWinsClass(medals.gold)}>
            {medals.gold}
            <span className={rc.statsUnit}>回</span>
          </dd>
        </div>
        <div className={rc.statsItem4}>
          <dt className={rc.statsKey}>2位</dt>
          <dd className={rc.statsValue}>
            {medals.silver}
            <span className={rc.statsUnit}>回</span>
          </dd>
        </div>
        <div className={rc.statsItem4}>
          <dt className={rc.statsKey}>3位</dt>
          <dd className={rc.statsValue}>
            {medals.bronze}
            <span className={rc.statsUnit}>回</span>
          </dd>
        </div>
        <div className={rc.statsItem4}>
          <dt className={rc.statsKey}>収録記録数</dt>
          <dd className={rc.statsValue}>
            {rows.length.toLocaleString()}
            <span className={rc.statsUnit}>件</span>
          </dd>
        </div>
      </dl>

      {showMedalYears ? (
        <figure className={rc.figure}>
          <figcaption>
            <span className={`block ${rc.figureTitle}`}>{hasBoth ? "全日本級の大会の年ごとのメダル数" : "年ごとのメダル数"}</span>
            <span className={`block ${rc.figureSub}`}>
              Final Aで3位以内に入った数。棒の上の数字は合計{hasBoth ? "。インターハイは含まない" : ""}
            </span>
          </figcaption>
          <MedalLegend />
          <MedalYears years={medalYears} label={`${organization}の年ごとのメダル数`} />
        </figure>
      ) : null}

      {interhighRows.length > 0 ? (
        <section className="static-section">
          <h2>インターハイの成績</h2>
          <div className="static-table-wrap">
            <table className="static-table is-rows">
              <caption className="static-table-caption">
                {organization}のインターハイ(全国高校総体)決勝の成績。タイムは1000m
              </caption>
              <thead>
                <tr>
                  <th>年</th>
                  <th>種目</th>
                  <th>選手</th>
                  <th>順位</th>
                  <th className="cell-value">タイム</th>
                </tr>
              </thead>
              <tbody>
                {interhighRows.map((row) => {
                  const competitionPath = `/results/${row.year}/${encodeURIComponent(row.competition_name)}`;
                  return (
                    <tr key={row.id}>
                      <td className="cell-sub">
                        <Link href={competitionPath}>{row.year}</Link>
                      </td>
                      <td className="cell-main">
                        <Link href={`${competitionPath}/${encodeURIComponent(row.event_name)}`}>{row.event_name}</Link>
                      </td>
                      <td className={isAthleteRecord(row) ? "cell-sub" : "cell-pc"}>
                        {isAthleteRecord(row) ? (
                          <Link href={`/athletes/${encodeURIComponent(row.crew_name)}`}>{row.crew_name}</Link>
                        ) : (
                          <span aria-label="クルー種目のため選手名なし">–</span>
                        )}
                      </td>
                      <td className="cell-rank">
                        <span className={rc.rankBadgeClass(row.rank)}>{row.rank}</span>
                      </td>
                      <td className="cell-value">{row.time_display}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {standardRows.length > 0 ? (
        <>
          <section className="static-section">
            <h2>{hasBoth ? "全日本級の大会の種目別ベストタイム" : "種目別ベストタイム"}</h2>
            <div className="static-table-wrap">
              <table className="static-table is-rows">
                <caption className="static-table-caption">
                  {organization}の種目別ベストタイム（収録データ内{hasBoth ? "、2000m" : ""}）
                </caption>
                <thead>
                  <tr>
                    <th>種目</th>
                    <th className="cell-value">ベストタイム</th>
                    <th>年</th>
                    <th>大会</th>
                  </tr>
                </thead>
                <tbody>
                  {bestRows.map((row) => (
                    <tr key={row.event_name}>
                      <td className="cell-main">
                        {hasRecordPage(row) ? (
                          <Link href={`/records/${encodeURIComponent(row.event_name)}`}>{row.event_name}</Link>
                        ) : (
                          row.event_name
                        )}
                      </td>
                      <td className="cell-value">{row.time_display}</td>
                      <td className="cell-sub">{row.year}</td>
                      <td className="cell-sub">
                        <Link href={`/results/${row.year}/${encodeURIComponent(row.competition_name)}`}>
                          {row.competition_name}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="static-section">
            <h2>{hasBoth ? "全日本級の大会の年度別戦績" : "年度別戦績"}</h2>
            <div className="static-table-wrap">
              <table className="static-table">
                <caption className="static-table-caption">{organization}の年度別戦績（Final Aのメダル数）</caption>
                <thead>
                  <tr>
                    <th>年</th>
                    <th>記録数</th>
                    <th>優勝</th>
                    <th>2位</th>
                    <th>3位</th>
                  </tr>
                </thead>
                <tbody>
                  {yearSummaries.map((summary) => (
                    <tr key={summary.year}>
                      <td>
                        <Link href={`/results/${summary.year}`}>{summary.year}</Link>
                      </td>
                      <td>{summary.count}</td>
                      <td>{summary.gold}</td>
                      <td>{summary.silver}</td>
                      <td>{summary.bronze}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      <p className="static-cta">
        個別のレース結果は
        <Link href={`/search?${new URLSearchParams({ organization }).toString()}`}>
          記録検索ページで{organization}の記録を開く
        </Link>
        と確認できます。
      </p>
    </main>
  );
}
