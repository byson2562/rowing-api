// 大会結果ページ(/results/[year]/[competition])のクラス文字列の単一ソース。
// 色は rn-* トークンと、検索ページと同じ順位バッジ色だけを使う(docs/design-rules.md §2・§6)。

// 大会ページ: 見出しブロック直下のメタ行とボタン
export const metaLine = "mt-4 mb-0 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] leading-[1.6] text-rn-meta [font-variant-numeric:tabular-nums]";
// 共有リンクは単独で置くときの上余白(10px)を消し、隣のボタンと高さをそろえる
export const metaActions =
  "mt-6 flex flex-wrap items-center gap-3 [&_.share-x-link]:mt-0 [&_.share-x-link]:min-h-[34px] max-[768px]:[&_.share-x-link]:min-h-10";

// 図(上罫線が墨の版。大会ページの先頭の図に使う)
export const figureRuled = "mx-0 mt-12 mb-0 border-t border-rn-border-strong pt-5";

// 種目別の結果: md以上で2列の小さな表
export const eventGrid = "mt-3 grid grid-cols-1 gap-x-10 gap-y-3 md:grid-cols-2";
export const eventBlock = "border-t border-rn-border pt-3.5 pb-2";
export const eventHeading = "m-0 flex items-baseline gap-2.5 text-[18px] font-bold leading-[1.5] text-rn-text";
export const eventHeadingLink = "text-rn-text no-underline hover:underline";
export const eventMore = "ml-auto whitespace-nowrap text-[12px] font-medium text-rn-meta no-underline hover:underline max-md:inline-flex max-md:min-h-10 max-md:items-center";
// グローバルの table { min-width: 980px; table-layout: fixed } を打ち消す(2列グリッドに収める)
export const eventTable =
  "mt-2 w-full min-w-0 border-collapse text-[13px] leading-[1.5] [font-variant-numeric:tabular-nums] [table-layout:auto]";
export const eventTd = "border-b border-rn-border-soft px-2 py-1.5 align-middle max-md:py-0";
export const eventTdRank = `${eventTd} w-[34px] pl-0`;
export const eventTdTime = `${eventTd} w-[70px] whitespace-nowrap text-right font-bold text-rn-text`;
export const eventTdGap = `${eventTd} w-[64px] whitespace-nowrap pr-0 text-right text-[12px] text-rn-meta`;
// スマホでも押せる高さ(40px)
export const crewName =
  "text-[13px] font-medium text-rn-text no-underline hover:underline max-md:inline-flex max-md:min-h-10 max-md:items-center";
export const crewOrg = "text-[12px] text-rn-meta max-md:pl-1";
// 選手名と所属。スマホで所属が長いときは、名前の右の列の中で折り返す
export const crewAthlete = "max-md:flex max-md:items-center max-md:[&>a]:shrink-0";

// 順位バッジ(サイト共通。docs/design-rules.md §6)。基底と色は排他で合成する
// 1位=青地白文字 / 2〜3位=灰青地 / 4位以下=薄灰地。金銀銅は使わない
const badgeBase =
  "inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[12px] font-bold leading-none [font-variant-numeric:tabular-nums]";
// 青と灰青は Final A の着順と歴代順位だけ。Final B は1着でも優勝ではないので、全順位を薄灰にする
export function rankBadgeClass(rank: number, finalGroup = "Final A"): string {
  if (finalGroup !== "Final A") return `${badgeBase} bg-rn-surface-soft text-rn-muted`;
  if (rank === 1) return `${badgeBase} bg-rn-primary text-white`;
  if (rank <= 3) return `${badgeBase} bg-rn-primary-soft text-rn-text`;
  return `${badgeBase} bg-rn-surface-soft text-rn-muted`;
}

// ---- 一段組ページ(選手・大会)の見出しブロック ----
export const narrowPage = "mx-auto max-w-[760px]";
export const eyebrow = "m-0 text-[13px] font-normal leading-[1.6] text-rn-meta";
// .hero の h1 の上に置く版(団体ページ)
export const eyebrowHero = "mt-6 mb-2 text-[13px] font-normal leading-[1.6] text-rn-meta";
export const personName = "mt-3.5 mb-0 text-[40px] font-bold leading-[1.3] tracking-[0.02em] text-rn-text max-[640px]:text-[32px]";
export const affiliation = "mt-2 mb-0 text-[14px] leading-[1.7] text-rn-muted";
export const lead = "mt-6 mb-0 text-[17px] leading-[1.95] text-rn-text-body";

// 統計 dl(3列。上罫線は墨、下罫線は灰)
export const statsDl = "mt-9 mb-0 grid grid-cols-3 border-t border-rn-border-strong border-b border-rn-border";
export const statsDl4 = "mt-9 mb-0 grid grid-cols-4 border-t border-rn-border-strong border-b border-rn-border max-[640px]:grid-cols-2";
// PC は4列(2つ目以降に縦線)、スマホは2列2段(右の列だけ縦線、下の段に横線)。幅ごとに排他で書く
export const statsItem4 =
  "py-4 min-[641px]:[&:nth-child(n+2)]:border-l min-[641px]:[&:nth-child(n+2)]:border-rn-border min-[641px]:[&:nth-child(n+2)]:pl-5 " +
  "max-[640px]:[&:nth-child(even)]:border-l max-[640px]:[&:nth-child(even)]:border-rn-border max-[640px]:[&:nth-child(even)]:pl-5 " +
  "max-[640px]:[&:nth-child(n+3)]:border-t max-[640px]:[&:nth-child(n+3)]:border-rn-border";
export const statsItem = "py-4 [&+&]:border-l [&+&]:border-rn-border [&+&]:pl-5";
export const statsKey = "text-[12px] leading-[1.5] text-rn-meta";
const statsValueBase = "mx-0 mt-1 mb-0 text-[32px] font-bold leading-[1.2] [font-variant-numeric:tabular-nums]";
export const statsValue = `${statsValueBase} text-rn-text`;
// 「優勝」の数。1回以上なら青(図の青と同じ意味)、0回は墨のまま
export function statsWinsClass(wins: number): string {
  return wins > 0 ? `${statsValueBase} text-rn-primary` : statsValue;
}
export const statsUnit = "ml-1 text-[14px] font-normal text-rn-text";

// 図(上罫線なし版。統計 dl の直後に置く)
export const figure = "mx-0 mt-12 mb-0";
export const figureTitle = "text-[16px] font-bold leading-[1.5] text-rn-text";
export const figureSub = "mt-1.5 mb-4 text-[13px] leading-[1.6] text-rn-meta";
export const figureNote = "mt-4 mb-0 text-[12px] leading-[1.8] text-rn-meta";

// 大会ページの h1(正式名の先頭セグメント)。.hero h1 と同じ 38px/1.4
export const pageTitle = "mt-3.5 mb-0 text-[38px] font-bold leading-[1.4] tracking-normal text-rn-text max-[640px]:text-[28px]";

// ---- 種目別の優勝クルーの表(大会ページの先頭とホームの最新大会) ----
// PC は 種目 / 優勝クルー / タイム(/ 前年)の表。スマホは1行を「種目・タイム」と「クルー」の2段に積む。
// グローバルの table { min-width: 980px; table-layout: fixed } を打ち消す
export const championsTable =
  "w-full min-w-0 border-collapse text-[14px] leading-[1.5] [font-variant-numeric:tabular-nums] [table-layout:auto] max-md:block";
// 1200px の版面に置くとき、種目とタイムが離れすぎない幅に収める
export const championsWrap = "max-w-[800px]";
export const championsHead = "max-md:sr-only";
export const championsTh = "px-0 py-2 pr-4 text-left last:pr-0";
export const championsThTime = "px-0 py-2 pr-4 text-right";
export const championsBody = "max-md:block";
export const championsRow =
  "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-baseline max-md:gap-x-3 max-md:border-b max-md:border-rn-border max-md:py-0.5";
const championsCellBase = "px-0 py-2.5 pr-4 align-baseline max-md:border-0 max-md:p-0";
export const championsEvent = `${championsCellBase} text-[14px] font-medium text-rn-text whitespace-nowrap max-md:whitespace-normal`;
// スマホでも押せる高さ(40px)。種目は下、クルーは上に寄せ、同じ行の2段を近づける。PC は行の高さに任せる
export const championsEventLink = "text-rn-text no-underline hover:underline max-md:inline-flex max-md:min-h-10 max-md:items-end max-md:pb-px";
export const championsCrew = `${championsCellBase} max-md:col-start-1 max-md:[&_a]:items-start max-md:[&_a]:pt-px max-md:[&>span]:items-baseline`;
export const championsTime = `${championsCellBase} whitespace-nowrap text-right font-bold text-rn-text max-md:col-start-2 max-md:row-start-1`;
export const championsPrev = `${championsCellBase} pr-0 text-[13px] text-rn-meta max-md:col-start-2 max-md:max-w-[150px] max-md:text-right max-md:text-[12px]`;
export const championsDefended = "ml-1.5 font-medium text-rn-text";

// ---- メダル数の図(団体ページ・大会ページ・ホーム)。青=優勝、灰青=2〜3位 ----
export const medalLegend = "m-0 flex gap-x-3.5 text-[11px] leading-[1.4] text-rn-meta";
export const medalLegendItem = "inline-flex items-center gap-1.5";
export const medalLegendSwatch = "inline-block h-2.5 w-2.5";
export const medalGroups = "grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2";
export const medalGroupTitle = "mt-0 mb-2 text-[14px] font-bold leading-[1.5] text-rn-text";
export const medalBars = "m-0 grid list-none gap-2.5 p-0";
export const medalBarHead = "flex items-baseline justify-between gap-3 text-[13px] leading-[1.5]";
// スマホでも押せる高さ(40px)
export const medalBarLink =
  "font-medium text-rn-text no-underline hover:underline max-md:inline-flex max-md:min-h-10 max-md:items-center";
export const medalBarValue = "flex shrink-0 gap-2 text-rn-meta [font-variant-numeric:tabular-nums]";
export const medalBarTrack = "mt-1 flex h-2.5 bg-rn-surface-soft max-md:mt-0";
// 年ごとの縦棒。棒と年の目盛りで同じ列幅を使う
const medalYearsColumns = "grid auto-cols-fr grid-flow-col gap-x-1.5 max-[640px]:gap-x-1";
export const medalYearsGrid = `${medalYearsColumns} items-end border-b border-rn-border-strong`;
export const medalYearsColumn = "flex flex-col justify-end";
export const medalYearsTotal =
  "mb-1 text-center text-[11px] leading-none text-rn-meta [font-variant-numeric:tabular-nums]";
export const medalYearsAxis = `${medalYearsColumns} mt-2 text-center text-[11px] leading-[1.4] text-rn-meta [font-variant-numeric:tabular-nums]`;

// ---- 団体ページの「出場したレース」(年ごとの開閉 → 大会ごとの表) ----
export const racesYears = "max-w-[800px] border-t border-rn-border-strong";
export const racesYear = "border-b border-rn-border";
export const racesSummary =
  "cursor-pointer py-3 text-[14px] leading-[1.5] text-rn-muted hover:bg-rn-surface-soft focus-visible:outline-2 focus-visible:outline-rn-primary [font-variant-numeric:tabular-nums] [&>span+span]:ml-3";
export const racesYearLabel = "ml-1 text-[16px] font-bold text-rn-text";
export const racesWins = "font-bold text-rn-primary";
export const racesCount = "text-[13px] text-rn-meta";
// グローバルの table { min-width: 980px } を打ち消す。行が数百になる団体があるので、行やセルにはクラスを付けず表に1回だけ書く。
// 列は 種目・クルー / 順位(「Final A 1位」)/ タイム。2・3列目の幅を決め、大会が変わってもそろえる
export const racesTable =
  "mb-6 w-full min-w-0 border-collapse text-[14px] leading-[1.5] text-rn-text [font-variant-numeric:tabular-nums] [table-layout:auto] " +
  "[&_caption]:pt-2 [&_caption]:pb-2 [&_caption]:text-left [&_caption]:font-bold [&_caption]:leading-[1.6] [&_caption]:[caption-side:top] " +
  "[&_a]:text-rn-text [&_a]:no-underline [&_a:hover]:underline max-md:[&_a]:inline-flex max-md:[&_a]:min-h-10 max-md:[&_a]:items-center " +
  "[&_td]:border-t [&_td]:border-b-0 [&_td]:border-rn-border [&_td]:px-0 [&_td]:py-2 [&_td]:align-middle max-md:[&_td]:py-0.5 " +
  "[&_td:nth-child(1)]:font-medium [&_small]:block [&_small]:[word-break:keep-all] [&_small]:pr-4 [&_small]:text-[12px] [&_small]:font-normal [&_small]:leading-[1.6] [&_small]:text-rn-meta max-md:[&_small]:pb-2 " +
  "[&_td:nth-child(2)]:w-[110px] max-md:[&_td:nth-child(2)]:w-[88px] [&_td:nth-child(2)]:whitespace-nowrap [&_td:nth-child(2)]:text-[12px] [&_td:nth-child(2)]:text-rn-meta " +
  "[&_td:nth-child(2)>*]:ml-1.5 [&_td:nth-child(2)>*]:text-[14px] [&_strong]:font-bold [&_strong:not([class])]:text-rn-text " +
  "[&_td:nth-child(3)]:w-[84px] max-md:[&_td:nth-child(3)]:w-[64px] [&_td:nth-child(3)]:whitespace-nowrap [&_td:nth-child(3)]:text-right [&_td:nth-child(3)]:font-bold";
// 団体名と違うクルー名・選手名。PC は種目の右、スマホは種目の下に左をそろえて置く
export const racesCrew =
  "ml-3 text-[13px] font-normal text-rn-muted max-md:ml-0 max-md:block max-md:pb-2 max-md:[&:has(a)]:-mt-2.5 max-md:[&:has(a)]:pb-0";
// 種目別の結果ページで、クルー名の下に置く漕手の氏名。keep-all は、氏名の途中でなく「、」で折り返すため
export const crewMembers = "block [word-break:keep-all] text-[12px] font-normal leading-[1.6] text-rn-meta max-md:pb-2";
