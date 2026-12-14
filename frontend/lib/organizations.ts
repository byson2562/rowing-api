// 団体の台帳(data/organizations.json)。団体ごとの種類・都道府県・別表記を持つ。仕様は docs/interhigh-spec.md §2-4。
//
// 種類は台帳を正とし、台帳に無い団体(JARA の毎日の取り込みで増えた新しい団体など)だけ名前から推測する。
// 検索ページ(ブラウザ)からも使うので、Node 専用 API は使わない。

import ledgerJson from "../data/organizations.json";

export type OrganizationType = "university" | "high_school" | "company_club" | "prefecture_team" | "mixed";

export type OrganizationEntry = {
  type: OrganizationType;
  prefecture?: string;
  /** 取り込みのときに正式名へ寄せる別表記。データには正式名だけが入る */
  aliases?: string[];
};

export const ORGANIZATION_TYPE_LABELS: Record<OrganizationType, string> = {
  university: "大学",
  high_school: "高校",
  company_club: "社会人・クラブ",
  prefecture_team: "都道府県選抜",
  mixed: "混成クルー"
};

const LEDGER = ledgerJson as Record<string, OrganizationEntry>;

// 名前に含まれていれば学生の団体とみなす語(台帳に無い団体の推測用)
const STUDENT_KEYWORDS = ["大学", "短期大学", "大学校", "高専", "高校", "高等学校", "中学", "中等", "学園", "学院", "専門学校"];

// 混成クルーは「一橋大・東京大混成」のように略称でつながるので、学生かどうかは略称で見る
const STUDENT_MIXED_ABBREV_KEYWORDS = [
  "一橋大",
  "東京大",
  "大阪大",
  "神戸大",
  "北大",
  "名大",
  "名工",
  "南山",
  "筑波",
  "青学",
  "海洋",
  "東北",
  "新潟",
  "山形",
  "国茶",
  "大阪神戸"
];

/** 台帳に無い団体の種類を名前から推測する */
export function inferOrganizationType(name: string): OrganizationType {
  if (name.includes("混成")) return "mixed";
  if (/高校|高等学校|中高$/.test(name)) return "high_school";
  if (STUDENT_KEYWORDS.some((keyword) => name.includes(keyword))) return "university";
  if (/選抜$/.test(name)) return "prefecture_team";
  return "company_club";
}

export function organizationEntry(name: string): OrganizationEntry | null {
  return LEDGER[name] ?? null;
}

export function organizationType(name: string): OrganizationType {
  return LEDGER[name]?.type ?? inferOrganizationType(name);
}

export function organizationPrefecture(name: string): string | null {
  return LEDGER[name]?.prefecture ?? null;
}

/** 大学・高校(と、学生どうしの混成クルー)なら true。検索の「学生/社会人」の絞り込みに使う */
export function isStudentOrganization(name: string): boolean {
  const type = organizationType(name);
  if (type === "university" || type === "high_school") return true;
  if (type === "mixed") return STUDENT_MIXED_ABBREV_KEYWORDS.some((keyword) => name.includes(keyword));
  return false;
}

/** 別表記を正式名に寄せる。台帳に無い名前はそのまま返す(取り込みのスクリプトが使う) */
export function canonicalOrganizationName(name: string): string {
  if (LEDGER[name]) return name;
  const found = Object.entries(LEDGER).find(([, entry]) => entry.aliases?.includes(name));
  return found ? found[0] : name;
}

export function ledgerEntries(): [string, OrganizationEntry][] {
  return Object.entries(LEDGER);
}
