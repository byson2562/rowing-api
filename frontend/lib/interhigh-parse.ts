// インターハイの記録報告書(PDF を `pdftotext -layout` で文字にしたもの)から決勝の結果を読む。
// 仕様は docs/interhigh-spec.md §2-3・§3。取り込みの CLI は scripts/import-interhigh.ts。
//
// 「競漕成績一覧表」の1レースは次の形(着順の行が6本。種目と組の見出しは行の間に挟まる):
//
//   121    1   熊本県  寺田 智香（菊池高校）      3 3:50.34 1:51.75   小雨
//  13:10   2   福井県  藤田 益多（美方高校）      4 3:54.67 1:54.95
// 女子１ｘ
//          3   長崎県  稲田 沙久良（大村城南高校）   5 3:56.24 1:57.90
//   決勝
//          4   …

export type InterhighFinalRow = {
  event_name: string;
  rank: number;
  prefecture: string;
  crew_name: string;
  organization: string;
  time_seconds: number;
};

const EVENT_NAMES: Record<string, string> = {
  "1x": "シングルスカル",
  "2x": "ダブルスカル",
  "4x+": "舵手つきクォドルプル"
};

// 着順の行。先頭にレース番号か発艇時刻が付くことがある。着順は「1」か「①」(次のレースへの勝ち上がり)
const ROW_PATTERN =
  /^\s*(?:(\d{1,3})\s+|\d{1,2}:\d{2}\s+)?([1-9]|[①-⑨])\s+(\S+?[都道府県])\s+(.+?)\s+([1-9])\s+(\d{1,2}:\d{2}\.\d{2})\s+\d{1,2}:\d{2}\.\d{2}/;
const STAGE_PATTERN = /^\s*(決勝|準決勝|準々決勝|予選|敗者復活戦?)\s*$/;
const CIRCLED = "①②③④⑤⑥⑦⑧⑨";

function nfkc(value: string): string {
  return value.normalize("NFKC");
}

function eventNameOf(line: string): string | null {
  const matched = nfkc(line).trim().match(/^(男子|女子)\s*([124]x\+?)$/i);
  if (!matched) return null;
  const boat = EVENT_NAMES[matched[2].toLowerCase()];
  return boat ? `${matched[1]}${boat}` : null;
}

function toSeconds(value: string): number {
  const [minutes, rest] = value.split(":");
  return Math.round((Number(minutes) * 60 + Number(rest)) * 100) / 100;
}

/** 「寺田 智香（菊池高校）」→ 選手と学校。クルー種目は学校名だけなので、クルー名も団体名も学校名 */
export function splitCrew(value: string): { crew_name: string; organization: string } {
  const text = value.replace(/[\s　]+/g, " ").trim();
  const matched = text.match(/^(.+?)[（(](.+)[）)]$/);
  if (matched) return { crew_name: matched[1].trim(), organization: matched[2].trim() };
  const school = text.replace(/\s+/g, "");
  return { crew_name: school, organization: school };
}

type Race = { event: string | null; stage: string | null; rows: InterhighFinalRow[] };

/** 決勝のレースだけを返す。種目ごとに着順 1〜6 がそろわない場合は例外にする(読み違いを黙って入れない) */
export function parseInterhighFinals(text: string): InterhighFinalRow[] {
  const races: Race[] = [];
  let current: Race | null = null;

  for (const line of text.split(/\r?\n/)) {
    const row = line.match(ROW_PATTERN);
    if (row) {
      if (row[1] !== undefined) {
        current = { event: null, stage: null, rows: [] };
        races.push(current);
      }
      if (!current) continue;
      const rankText = row[2];
      const circled = CIRCLED.indexOf(rankText);
      const { crew_name, organization } = splitCrew(row[4]);
      current.rows.push({
        event_name: "",
        rank: circled >= 0 ? circled + 1 : Number(rankText),
        prefecture: row[3],
        crew_name,
        organization,
        time_seconds: toSeconds(row[6])
      });
      continue;
    }
    if (!current) continue;
    const event = eventNameOf(line);
    if (event) {
      current.event = event;
      continue;
    }
    const stage = line.match(STAGE_PATTERN);
    if (stage) current.stage = stage[1];
  }

  const finals = races.filter((race) => race.stage === "決勝");
  const seen = new Set<string>();
  return finals.flatMap((race) => {
    if (!race.event) throw new Error(`決勝の種目が読めない: ${JSON.stringify(race.rows[0])}`);
    if (seen.has(race.event)) throw new Error(`決勝が2つある: ${race.event}`);
    seen.add(race.event);
    const ranks = race.rows.map((row) => row.rank).join(",");
    if (ranks !== "1,2,3,4,5,6") throw new Error(`${race.event} の決勝の着順が 1〜6 でない: ${ranks}`);
    return race.rows.map((row) => ({ ...row, event_name: race.event as string }));
  });
}
