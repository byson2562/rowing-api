import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties, ReactNode } from "react";

import * as ac from "../../components/article/article-classes";
import SiteLogo from "../../components/brand/SiteLogo";
import { ErrorMessage, RequiredLabel, SentMessage } from "../../components/contact-forms";
import * as lp from "../../components/lp/lp-classes";
import { ChampionsTable, championRows } from "../../components/results/champions-table";
import { MedalBars, MedalLegend, MedalYears } from "../../components/results/medal-figures";
import { OrganizationRaces } from "../../components/results/organization-races";
import { RankTimeline } from "../../components/results/rank-timeline";
import * as rc from "../../components/results/results-classes";
import { sx } from "../../components/search/search-classes";
import Button from "../../components/ui/Button";
import { medalCounts, medalsByYear, topGoldOrganizations } from "../../lib/medals";
import { racesByYear } from "../../lib/organization-races";
import { ShareXLink } from "../components/share-x-link";
import { allResults, availableYears, competitionsByRecency, getAthleteResults, sortForIndex } from "../../lib/results-data";

// 部品の一覧(/design)。開発環境だけのページで、拡張子 .dev.tsx は next.config.mjs が本番ビルドの対象から外す。
// 絵を描き直さず、サイトの部品・クラス文字列・データをそのまま読む。ここだけの見た目は下の style に閉じ込め、
// Tailwind のクラスを新しく書かない(本番の CSS に混ざるため)。

export const metadata = { title: "部品の一覧（開発用）", robots: { index: false, follow: false } };

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" };
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "20px 24px" };
const note: CSSProperties = { margin: "0 0 20px", fontSize: 13, lineHeight: 1.7, color: "var(--meta)" };
const label: CSSProperties = { margin: "0 0 8px", fontSize: 12, lineHeight: 1.5, color: "var(--meta)" };

function Section({ id, title, source, children }: { id: string; title: string; source: string; children: ReactNode }) {
  return (
    <section id={id} style={{ marginTop: 64 }}>
      <h2 className="lp-section-title">{title}</h2>
      <p style={note}>{source}</p>
      {children}
    </section>
  );
}

function Sample({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <p style={label}>{name}</p>
      {children}
    </div>
  );
}

const COLORS: [token: string, use: string][] = [
  ["--primary", "図・優勝・ロゴ・主ボタン・選択中"],
  ["--primary-dark", "主ボタンの hover"],
  ["--primary-soft", "2〜3位・図の副系列"],
  ["--text", "見出し・リンク・ボタンの文字"],
  ["--text-body", "本文"],
  ["--muted", "説明"],
  ["--meta", "日付・ラベル・表ヘッダー"],
  ["--border-strong", "表と節の上の線"],
  ["--border-control", "入力欄の枠"],
  ["--border", "行の線"],
  ["--border-soft", "図の目盛り"],
  ["--surface-soft", "hover・棒の地・4位以下のバッジ"],
  ["--bg", "背景"]
];

const TYPE: [name: string, size: number, lineHeight: number, weight: number][] = [
  ["h1", 38, 1.4, 700],
  ["h2", 24, 1.5, 700],
  ["一覧の見出し", 18, 1.5, 700],
  ["リード", 17, 1.95, 400],
  ["本文", 16, 1.95, 400],
  ["UI・表", 14, 1.5, 400],
  ["日付・注記", 13, 1.6, 400],
  ["表ヘッダー", 12, 1.5, 500],
  ["図のラベル", 11, 1.4, 400]
];

const NAV = [
  ["color", "色"],
  ["type", "文字"],
  ["logo", "ロゴ"],
  ["button", "ボタン"],
  ["form", "フォーム"],
  ["badge", "順位バッジ"],
  ["stats", "統計の数字"],
  ["table", "表"],
  ["figure", "図"],
  ["list", "一覧と注記"]
];

const ORGANIZATION = "日本大学";

export default async function DesignPage() {
  const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
  const colorValue = (token: string) => css.match(new RegExp(`^\\s*${token}:\\s*([^;]+);`, "m"))?.[1] ?? "globals.css に無い";

  const all = await allResults();
  const latestYear = Math.max(...availableYears());
  const latestRows = all.filter((item) => item.year === latestYear);
  const competition = competitionsByRecency(latestRows)[0];
  const champions = championRows(
    sortForIndex(latestRows.filter((item) => item.competition_name === competition)),
    `/results/${latestYear}/${encodeURIComponent(competition)}`
  ).slice(0, 4);

  const organizationRows = all.filter((item) => item.organization === ORGANIZATION);
  const medals = medalCounts(organizationRows);
  const medalYears = medalsByYear(organizationRows, [...availableYears()].sort((a, b) => a - b));
  const raceRows = latestRows
    .filter((item) => item.competition_name === competition && item.event_name === "男子シングルスカル" && item.final_group === "Final A")
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);
  const golds = topGoldOrganizations(all.filter((item) => item.event_name.includes("男子")), 5);

  // 順位の推移は、Final A の出場がいちばん多い選手で見せる
  const races = new Map<string, number>();
  for (const item of all) {
    if (item.final_group === "Final A" && item.event_name.includes("シングルスカル")) {
      races.set(item.crew_name, (races.get(item.crew_name) ?? 0) + 1);
    }
  }
  const athlete = [...races.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const athleteRaces = (await getAthleteResults(athlete)).filter((item) => item.final_group === "Final A");

  return (
    <main className="site-container">
      <h1 className={rc.pageTitle}>部品の一覧</h1>
      <p className={rc.lead}>
        サイトで使っている部品を、実物のまま並べています。開発環境だけのページで、本番には出ません。決まりは docs/design-rules.md にあります。
      </p>
      <nav aria-label="部品の種類" style={{ ...row, marginTop: 24, fontSize: 14 }}>
        {NAV.map(([id, text]) => (
          <a key={id} href={`#${id}`}>
            {text}
          </a>
        ))}
      </nav>

      <Section id="color" title="色" source="app/globals.css の :root。値はファイルから読んでいます">
        <div style={grid}>
          {COLORS.map(([token, use]) => (
            <div key={token}>
              <div style={{ height: 56, background: `var(${token})`, border: "1px solid var(--border)" }} />
              <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: 1.6 }}>
                <b>{token}</b> {colorValue(token)}
                <br />
                <span style={{ color: "var(--meta)" }}>{use}</span>
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="type" title="文字" source="docs/design-rules.md §4。Noto Sans JP の 400・500・700 だけを使います">
        {TYPE.map(([name, size, lineHeight, weight]) => (
          <div key={name} style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0 24px", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ flex: "0 0 200px", fontSize: 12, color: "var(--meta)" }}>
              {name}　{size}px / {lineHeight} / {weight}
            </span>
            <span style={{ fontSize: size, lineHeight, fontWeight: weight }}>男子エイト 5分39秒04</span>
          </div>
        ))}
      </Section>

      <Section id="logo" title="ロゴ" source="components/brand/SiteLogo.tsx。形の元は logo.json、アイコンは public/favicon.svg">
        <div style={{ ...row, gap: 40 }}>
          <span style={{ color: "var(--primary)" }}>
            <SiteLogo className="block h-5 w-auto" />
          </span>
          <span style={{ color: "var(--primary)", width: 280 }}>
            <SiteLogo />
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="アイコン" width={64} height={64} />
        </div>
      </Section>

      <Section id="button" title="ボタン" source="components/ui/Button.tsx・ButtonLink.tsx。primary は1画面に1つ">
        <Sample name="primary / secondary">
          <div style={row}>
            <Button>記録を検索する</Button>
            <Button variant="secondary">お問い合わせ</Button>
          </div>
        </Sample>
        <Sample name="小さい版">
          <div style={row}>
            <Button size="sm">検索で見る</Button>
            <Button size="sm" variant="secondary">検索で見る</Button>
          </div>
        </Sample>
        <Sample name="押せない状態">
          <div style={row}>
            <Button disabled>送信する</Button>
            <Button variant="secondary" disabled>送信する</Button>
          </div>
        </Sample>
      </Section>

      <Section id="form" title="フォーム" source="components/search/search-classes.ts と components/lp/lp-classes.ts。フォーカスの枠は Tab キーで確かめます">
        <Sample name="性別の切り替え(左が選択中)">
          <div className={sx.genderTabs}>
            <button type="button" className={sx.genderTabActive} aria-pressed="true">すべて</button>
            <button type="button" className={sx.genderTabIdle} aria-pressed="false">男子</button>
            <button type="button" className={sx.genderTabIdle} aria-pressed="false">女子</button>
          </div>
        </Sample>
        <Sample name="入力欄(条件なし / 条件あり / 文字の入力)">
          <div style={grid}>
            <select className={sx.select} aria-label="条件なしの例"><option>種目(すべて)</option></select>
            <select className={sx.selectActive} aria-label="条件ありの例"><option>男子エイト</option></select>
            <input className={sx.control} placeholder="団体を検索して選択" aria-label="文字の入力の例" />
          </div>
        </Sample>
        <Sample name="絞り込み中のチップ / クリア">
          <div style={row}>
            <button type="button" className={sx.chipClearable}>
              <span>年: 2025</span>
              <span className={sx.chipClear} aria-hidden="true">×</span>
            </button>
            <button type="button" className={sx.filterActionBtn}>フィルタをクリア</button>
          </div>
        </Sample>
        <Sample name="団体の候補(先頭が選択中)">
          <div style={{ height: 120, maxWidth: 260 }}>
            <div style={{ position: "relative" }}>
            <div className={sx.comboboxMenu}>
              <button type="button" className={sx.comboboxOptionActive}>団体(すべて)</button>
              <button type="button" className={sx.comboboxOption}>日本大学</button>
              <button type="button" className={sx.comboboxOption}>明治大学</button>
            </div>
            </div>
          </div>
        </Sample>
        <Sample name="結果へ移動">
          <div style={{ display: "flex" }}>
            <a className={sx.resultsJump} href="#form">該当 502件の結果へ移動 ↓</a>
          </div>
        </Sample>
        <Sample name="0件のとき">
          <p className={sx.noMatch}>該当する記録がありません。条件を減らしてください。</p>
          <div className={sx.emptyResults}>
            <p className={sx.emptyResultsText}>現在のフィルタ条件では該当データがありません。条件を一部解除してください。</p>
            <button type="button" className={sx.emptyResultsBtn}>フィルタをクリアして再検索</button>
          </div>
        </Sample>
        <Sample name="グラフの読み込み中">
          <div style={{ position: "relative", height: 60 }}>
            <div className={sx.chartLoading}>
              <span className={sx.chartSpinner} aria-hidden="true" />
              <span>Loading...</span>
            </div>
          </div>
        </Sample>
        <Sample name="ページ番号(1が現在地)">
          <div className={sx.pagPages}>
            <button type="button" className={sx.pagBtn} disabled>前へ</button>
            <button type="button" className={sx.pageNumActive}>1</button>
            <button type="button" className={sx.pageNum}>2</button>
            <button type="button" className={sx.pagBtn}>次へ</button>
          </div>
        </Sample>
        <Sample name="お問い合わせの入力欄">
          <div style={{ maxWidth: 480 }}>
            <label className={lp.lpContactLabel}>
              <RequiredLabel>お名前</RequiredLabel>
              <input className={lp.lpContactInput} />
            </label>
            <label className={lp.lpContactLabel} style={{ marginTop: 12 }}>
              口数
              <select className={lp.lpContactSelect}><option>1口（年5,000円）</option></select>
            </label>
            <label className={lp.lpContactLabel} style={{ marginTop: 12 }}>
              メッセージ（任意）
              <textarea className={lp.lpContactTextarea} rows={3} />
            </label>
            <ErrorMessage />
            <SentMessage>お問い合わせを送信しました。内容を確認のうえ、メールでご連絡します。</SentMessage>
          </div>
        </Sample>
      </Section>

      <Section id="badge" title="順位バッジ" source="components/results/results-classes.ts の rankBadgeClass。青と灰青は Final A と歴代順位だけ">
        {["Final A", "Final B"].map((group) => (
          <Sample key={group} name={group}>
            <div style={{ ...row, gap: 8 }}>
              {[1, 2, 3, 4, 5, 6].map((rank) => (
                <span key={rank} className={rc.rankBadgeClass(rank, group)}>{rank}</span>
              ))}
            </div>
          </Sample>
        ))}
      </Section>

      <Section id="stats" title="統計の数字" source="results-classes.ts の stats*。優勝は1回以上なら青、0回は墨">
        <Sample name="団体ページ(4列、スマホは2列2段)">
          <dl className={rc.statsDl4}>
            {([["優勝", medals.gold, "回"], ["2位", medals.silver, "回"], ["3位", medals.bronze, "回"], ["収録記録数", organizationRows.length, "件"]] as const).map(([key, value, unit]) => (
              <div key={key} className={rc.statsItem4}>
                <dt className={rc.statsKey}>{key}</dt>
                <dd className={key === "優勝" ? rc.statsWinsClass(value) : rc.statsValue}>
                  {value}
                  <span className={rc.statsUnit}>{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Sample>
        <Sample name="優勝0回のとき">
          <span className={rc.statsWinsClass(0)}>
            0<span className={rc.statsUnit}>回</span>
          </span>
        </Sample>
      </Section>

      <Section id="table" title="表" source="components/results/champions-table.tsx、app/globals.css の .static-table、components/article/article-classes.ts">
        <Sample name={`種目別の優勝クルー(${latestYear}年 ${competition} の先頭4種目)`}>
          <ChampionsTable rows={champions} caption="種目別の優勝クルーの例" />
        </Sample>
        <Sample name="結果の表(.static-table.is-rows。640px以下は1行目に名前とタイム、2行目に補足)">
          <div className="static-table-wrap">
            <table className="static-table is-rows">
              <caption className="static-table-caption">着順の例</caption>
              <thead>
                <tr>
                  <th>順位</th>
                  <th>クルー</th>
                  <th>団体</th>
                  <th>タイム</th>
                </tr>
              </thead>
              <tbody>
                {raceRows.map((item) => (
                  <tr key={item.id}>
                    <td className="cell-rank"><span className={rc.rankBadgeClass(item.rank)}>{item.rank}</span></td>
                    <td className="cell-main"><a href="#table">{item.crew_name}</a></td>
                    <td className="cell-sub"><a href="#table">{item.organization}</a></td>
                    <td className="cell-value">{item.time_display}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Sample>
        <Sample name="数字だけの表(.static-table。スマホでも表のまま)">
          <div className="static-table-wrap">
            <table className="static-table">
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
                {medalYears.slice(-3).map((item) => (
                  <tr key={item.year}>
                    <td><a href="#table">{item.year}</a></td>
                    <td>{item.count}</td>
                    <td>{item.gold}</td>
                    <td>{item.silver}</td>
                    <td>{item.bronze}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Sample>
        <Sample name={`出場したレース(${ORGANIZATION} の直近2年。年ごとに開閉する)`}>
          <OrganizationRaces years={racesByYear(organizationRows).slice(0, 2)} />
        </Sample>
        <Sample name="記事の表(スマホは項目名つきの行に積む)">
          <div className={ac.articleTableWrap}>
            <table className={ac.articleTable}>
              <thead className={ac.articleThead}>
                <tr>
                  <th scope="col" className={ac.articleTh}>種目</th>
                  <th scope="col" className={ac.articleTh}>優勝</th>
                  <th scope="col" className={ac.articleTh}>タイム</th>
                </tr>
              </thead>
              <tbody className={ac.articleTbody}>
                {champions.map((item) => (
                  <tr key={item.eventName} className={ac.articleTr}>
                    <td className={ac.articleTd} data-label="種目">{item.eventName}</td>
                    <td className={ac.articleTd} data-label="優勝">{item.winner.organization}</td>
                    <td className={ac.articleTd} data-label="タイム">{item.winner.time_display}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Sample>
      </Section>

      <Section id="figure" title="図" source="components/results/medal-figures.tsx・rank-timeline.tsx。優勝は必ず青">
        <Sample name={`年ごとのメダル数(${ORGANIZATION})`}>
          <MedalLegend />
          <MedalYears years={medalYears} label={`${ORGANIZATION}の年ごとのメダル数`} />
        </Sample>
        <Sample name="優勝回数の横棒(男子)">
          <div style={{ maxWidth: 400 }}>
            <MedalBars rows={golds} max={golds[0].gold} goldOnly />
          </div>
        </Sample>
        <Sample name={`順位の推移(${athlete}選手)`}>
          <RankTimeline races={athleteRaces} label={`${athlete}選手のFinal Aの順位`} />
        </Sample>
      </Section>

      <Section id="list" title="一覧と注記" source="lp-classes.ts と article-classes.ts">
        <Sample name="更新履歴の行">
          <ul className={lp.lpReleaseList}>
            <li className={lp.lpReleaseItem}>
              <span className={lp.lpReleaseMonth}>2026年12月</span>
              <a href="#list" className={lp.lpReleaseLink}>インターハイの決勝結果を収録（2025年・2026年）</a>
            </li>
            <li className={lp.lpReleaseItem}>
              <span className={lp.lpReleaseMonth}>2026年11月</span>
              <a href="#list" className={lp.lpReleaseLink}>大会日程のページを公開</a>
            </li>
          </ul>
        </Sample>
        <Sample name="パンくずとシェア">
          <nav className="breadcrumbs" aria-label="パンくずの例">
            <a href="#list">ホーム</a>
            <span aria-hidden="true">›</span>
            <span>大会結果一覧</span>
          </nav>
          <ShareXLink text="部品の一覧" path="/" />
        </Sample>
        <Sample name="項目のブロック">
          <dl className={lp.lpFactGrid}>
            <div className={lp.lpFactBlock}>
              <dt className={lp.lpFactLabel}>更新方針</dt>
              <dd className={`ml-0 ${lp.lpFactBody}`}>大会期間中は1週間以内を目安に反映します。</dd>
            </div>
          </dl>
        </Sample>
        <Sample name="記事の注記">
          <div className={ac.articleNote}>
            <h3 className={ac.articleNoteTitle}>データについての注記</h3>
            <ul className={ac.articleNoteList}>
              <li>収録は2009年以降です。</li>
            </ul>
          </div>
        </Sample>
      </Section>
    </main>
  );
}
