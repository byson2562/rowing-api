// /about の「更新履歴」。新しい順に並べ、先頭から RELEASES_SHOWN 件を表示する。
// 載せるのは、大会の結果を収録したときと、新しく見られるものが増えたときだけ。
// 色や並べ方の変更、不具合の修正は載せない(基準は docs/design-rules.md §6「更新履歴」)
export type Release = { month: string; text: string; href: string };

export const RELEASES_SHOWN = 6;

export const RELEASES: Release[] = [
  { month: "2026-12", text: "クルーの漕手の氏名を収録（2022年から）", href: "/organizations" },
  { month: "2026-12", text: "団体のページに、過去に出場したレースと順位の一覧を追加", href: "/organizations" },
  { month: "2026-12", text: "団体と大会のページに、メダル数の図を追加", href: "/organizations" },
  { month: "2026-12", text: "インターハイの決勝結果を収録（2025年・2026年）", href: "/results" },
  { month: "2026-11", text: "大会日程のページを公開", href: "/schedule" },
  { month: "2026-10", text: "第67回全日本新人選手権の結果を収録", href: "/articles/freshman-championship-2026-results" },
  { month: "2026-09", text: "第53回全日本大学選手権（インカレ）の結果を収録", href: "/articles/university-championship-2026-results" },
  { month: "2026-07", text: "全日本社会人選手権の結果を収録（2016年から）", href: "/results" }
];

export function releaseMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  return `${year}年${Number(m)}月`;
}
