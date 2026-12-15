// 都道府県の並び(北から。総務省の都道府県コード順)

const PREFECTURES = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県",
  "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
  "鳥取県", "島根県", "岡山県", "広島県", "山口県",
  "徳島県", "香川県", "愛媛県", "高知県",
  "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"
];

export function isPrefecture(name: string): boolean {
  return PREFECTURES.includes(name);
}

/** 都道府県コード順の比較。一覧に無い名前(空文字を含む)は最後 */
export function comparePrefectures(a: string, b: string): number {
  const rank = (name: string) => {
    const index = PREFECTURES.indexOf(name);
    return index < 0 ? PREFECTURES.length : index;
  };
  return rank(a) - rank(b);
}
