#!/usr/bin/env python3
"""日本ローイング協会の大会日程ページを読み、frontend/data/schedule.json の更新案を作る。

    python3 scripts/jara/update_schedule.py --today YYYY-MM-DD [--html FILE] [--report FILE]

schedule.json を書き換え、変更点を Markdown で --report に出す。標準出力は
「変わったときは中身のハッシュ、変わっていなければ unchanged」。表を読めないときは
何も書かずに異常終了する(ページの作りが変わったことに気づけるように)。

表に無い項目(通称・category・ガイド記事)は、回数と年を除いた大会名で今の
schedule.json から引き継ぐ。年度が替わったら、終わった年度の収録大会を
previousCompetitions に残す(ホームの「最新の大会の優勝クルー」が、新年度の最初の
大会が終わるまで読む)。
"""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import sys
import unicodedata
import urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCHEDULE = ROOT / "frontend" / "data" / "schedule.json"
ARTICLES = ROOT / "frontend" / "app"
SOURCE = "https://www.jara.or.jp/race/current/"
WEEKDAYS = "月火水木金土日"
MIN_DOMESTIC = 5  # これより少なければ、表を読み違えたとみなす
FIELDS = {"start": "開始日", "end": "最終日", "area": "開催地", "course": "コース", "url": "大会ページ", "name": "大会名"}


class PageError(Exception):
    """日程表として読めないとき"""


class Page(HTMLParser):
    """見出し(panel-heading)ごとの表を、セルの {text, href, rowspan} の並びにする"""

    def __init__(self):
        super().__init__()
        self.title = ""
        self.tables = {}
        self._into = None  # title / heading / cell
        self._heading = ""
        self._cell = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        if tag == "h1" and "title" in classes:
            self._into = "title"
        elif tag == "div" and "panel-heading" in classes:
            self._into, self._heading = "heading", ""
        elif tag == "table":
            self.tables[self._heading.strip()] = []
        elif tag == "tr" and self.tables:
            self.tables[self._heading.strip()].append([])
        elif tag == "td" and self.tables:
            self._cell = {"text": "", "href": None, "rowspan": int(attrs.get("rowspan") or 1)}
            self.tables[self._heading.strip()][-1].append(self._cell)
            self._into = "cell"
        elif self._into == "cell" and tag == "br":
            self._cell["text"] += "\n"
        elif self._into == "cell" and tag == "a":
            self._cell["href"] = attrs.get("href")

    def handle_endtag(self, tag):
        if tag in ("h1", "div", "td"):
            self._into = None

    def handle_data(self, data):
        if self._into == "title":
            self.title += data
        elif self._into == "heading":
            self._heading += data
        elif self._into == "cell":
            self._cell["text"] += re.sub(r"\s+", " ", data)


def lines_of(cell):
    return [line.strip() for line in cell["text"].split("\n") if line.strip()]


def parse_dates(text, year, month):
    """「31日(金)～11/2(日)」を (開始日, 最終日, 曜日の食い違い) にする。読めなければ None"""
    text = re.sub(r"\s", "", unicodedata.normalize("NFKC", text))
    pattern = r"(?:(\d{1,2})[月/])?(\d{1,2})日?(?:\(([月火水木金土日])[^)]*\))?"
    match = re.fullmatch(rf"{pattern}(?:[~〜\-−–]{pattern})?", text)
    if not match:
        return None
    m1, d1, w1, m2, d2, w2 = match.groups()
    try:
        start = datetime.date(year, int(m1 or month), int(d1))
        end = start
        if d2:
            end = datetime.date(year, int(m2 or start.month), int(d2))
            if end < start and m2:  # 12月から1月へまたぐ
                end = end.replace(year=year + 1)
    except ValueError:
        return None
    if end < start:
        return None
    odd = any(w and WEEKDAYS[day.weekday()] != w for day, w in ((start, w1), (end, w2)))
    return start.isoformat(), end.isoformat(), odd


def parse_table(rows, season, international, notes):
    events = []
    year, month, left = season, None, 0
    for cells in rows:
        if not cells:  # 見出し行(th)
            continue
        if left == 0:
            label = re.sub(r"\s", "", unicodedata.normalize("NFKC", cells[0]["text"]))
            match = re.fullmatch(r"(?:(\d{4})年)?(\d{1,2})月", label)
            if match:
                year, month = int(match[1] or season), int(match[2])
            elif label == "未定":
                year, month = season, None
            else:
                raise PageError(f"月の欄を読めません: {label!r}")
            left = cells[0]["rowspan"]
            cells = cells[1:]
        left -= 1
        if month is None:  # 「未定」の行は列がまとめられていることがある
            text = " ".join(line for c in cells for line in lines_of(c))
            notes.append(f"日付が決まっていないため載せていません: {text}")
            continue
        if len(cells) != 3:
            raise PageError(f"{month}月の行の列数が違います: {[c['text'] for c in cells]}")
        when, name_cell, place = cells
        name = " ".join(lines_of(name_cell))
        where = lines_of(place)
        label = " ".join([f"{month}月", *lines_of(when), name])
        if where and where[0].startswith("オンライン開催"):
            continue  # 水上の大会ではない
        if re.search(r"中止|延期", name):
            notes.append(f"中止・延期の表記があるため載せていません: {label}")
            continue
        dates = parse_dates("".join(lines_of(when)), year, month)
        if not dates or not name or not where:
            notes.append(f"日付か会場が決まっていないため載せていません: {label}")
            continue
        if dates[2]:
            notes.append(f"日付と曜日が合いません。協会の記載を確かめてください: {label}")
        event = {"name": name, "start": dates[0], "end": dates[1]}
        event["area"] = " ".join(where) if international else where[0]
        if not international and len(where) > 1:
            event["course"] = " ".join(where[1:])
        if name_cell["href"] and not international:
            event["url"] = urljoin(SOURCE, name_cell["href"])
        events.append(event)
    if left:
        raise PageError("月の欄の行数と表の行数が合いません")
    return events


def parse_page(html):
    """(年度, 国内大会, 国際大会, 確かめてほしいこと) を返す"""
    page = Page()
    page.feed(re.sub(r"<!--.*?-->", "", html, flags=re.S))
    match = re.search(r"(\d{4})年度", unicodedata.normalize("NFKC", page.title))
    if not match:
        raise PageError(f"見出しから年度を読めません: {page.title.strip()!r}")
    season = int(match[1])
    notes = []

    def table(kind):
        found = [rows for heading, rows in page.tables.items() if kind in heading]
        if len(found) != 1:
            raise PageError(f"「{kind}」の表が {len(found)} 個あります")
        return parse_table(found[0], season, kind == "国際大会", notes)

    domestic, international = table("国内大会"), table("国際大会")
    if len(domestic) < MIN_DOMESTIC:
        raise PageError(f"国内大会が {len(domestic)} 件しか読めません")
    return season, domestic, international, notes


def series_of(name):
    """回数・年・競技名の表記ゆれを除いた名前。年度をまたいで同じ大会を引き当てるのに使う"""
    name = unicodedata.normalize("NFKC", name)
    return re.sub(r"第\d+回|\d{4}年?|ローイング|競漕|ボート競技|\s", "", name)


def venue_of(event):
    """帯や記事に出す短い会場名"""
    for short in ("戸田", "海の森"):
        if short in event.get("course", "") + event["area"]:
            return short
    return re.sub(r"^.+?[都道府県]|[市区町村]$", "", event["area"])


def build(current, season, domestic, international, today, notes):
    rolled = season != current["season"]
    # 1年休んだ大会も引き当てられるよう、前の年度も見る(同じ大会は新しい年度を優先)
    recorded = current.get("previousCompetitions", []) + current["competitions"]
    known = {series_of(e["name"]): e for e in current["otherDomestic"] + recorded}
    core = {series_of(c["name"]) for c in recorded}
    competitions, others = [], []
    for event in domestic:
        series = series_of(event["name"])
        old = known.get(series, {})
        extra = {k: old[k] for k in ("alias", "category", "guide") if k in old}
        if series in core:
            extra["venue"] = venue_of(event)
        order = ("name", "alias", "category", "start", "end", "venue", "area", "course", "url", "guide")
        merged = {**event, **extra}
        (competitions if series in core else others).append({k: merged[k] for k in order if k in merged})
    for missing in sorted({c["category"] for c in current["competitions"]} - {c["category"] for c in competitions}):
        notes.append(f"結果を収録している{missing}が表に見つかりません。中止か、大会名の変更です")

    updated = {
        **current,
        "season": season,
        "nextSeasonNote": f"{season + 1}年度の日程は、日本ローイング協会の発表後に掲載します。",
        "competitions": competitions,
        "otherDomestic": others,
        "international": international,
    }
    if rolled:
        updated["previousCompetitions"] = current["competitions"]
    if updated != current:
        updated["updatedAt"] = today
    return updated


def events_of(data):
    return [
        ("国内", sorted(data["competitions"] + data["otherDomestic"], key=lambda e: (e["start"], e["end"]))),
        ("国際", data["international"]),
    ]


def describe(event):
    period = event["start"] if event["start"] == event["end"] else f"{event['start']} 〜 {event['end']}"
    return f"{event['name']}({period}、{event.get('course') or event['area']})"


def changes(old, new):
    """同じ年度の中での追加・取り消し・変更"""
    found = []
    for (_, before), (_, after) in zip(events_of(old), events_of(new)):
        rest = list(before)
        for event in after:
            same = [e for e in rest if series_of(e["name"]) == series_of(event["name"])]
            match = next((e for e in same if e["start"] == event["start"]), same[0] if same else None)
            if match is None:
                found.append(f"追加: {describe(event)}")
                continue
            rest.remove(match)
            for key, label in FIELDS.items():
                if match.get(key) != event.get(key):
                    found.append(f"変更: {event['name']}の{label} {match.get(key) or 'なし'} → {event.get(key) or 'なし'}")
        found += [f"表から消えた大会: {describe(event)}" for event in rest]
    return found


def stale_links(season):
    """年度が替わると協会側で移動するページへのリンクが残っているファイル"""
    return sorted(
        str(path.relative_to(ROOT))
        for path in ARTICLES.rglob("*.tsx")
        if f"race/current/{season}" in path.read_text(encoding="utf-8")
    )


def report(old, new, notes):
    out = [f"日本ローイング協会の[大会日程]({SOURCE})から作った更新案です。", ""]
    if new["season"] != old["season"]:
        out += [f"## {new['season']}年度の日程が出ました", ""]
        for label, events in events_of(new):
            out += [f"### {label}大会", "", *(f"- {describe(e)}" for e in events), ""]
        links = stale_links(old["season"])
        if links:
            out += [
                "## 取り込んだあとに直すところ",
                "",
                f"協会は年度が替わると{old['season']}年のページを `/race/{old['season']}/` へ移します。"
                "次の記事のリンクと、要項の内容を直してください。",
                "",
                *(f"- `{path}`" for path in links),
                "",
            ]
    else:
        out += ["## 変更点", "", *(f"- {c}" for c in changes(old, new)), ""]
    if notes:
        out += ["## 確かめてほしいこと", "", *(f"- {n}" for n in notes), ""]
    return "\n".join(out)


def digest(data):
    body = {k: v for k, v in data.items() if k != "updatedAt"}
    return hashlib.sha256(json.dumps(body, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]


def fetch():
    with urllib.request.urlopen(SOURCE, timeout=30) as response:
        return response.read().decode("utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--today", required=True)
    parser.add_argument("--html", type=pathlib.Path)
    parser.add_argument("--schedule", type=pathlib.Path, default=SCHEDULE)
    parser.add_argument("--report", type=pathlib.Path)
    args = parser.parse_args()

    current = json.loads(args.schedule.read_text(encoding="utf-8"))
    try:
        season, domestic, international, notes = parse_page(args.html.read_text(encoding="utf-8") if args.html else fetch())
        if season < current["season"]:
            raise PageError(f"ページが古い年度です: {season}")
    except PageError as err:
        print(f"大会日程を読めません: {err}", file=sys.stderr)
        return 1
    updated = build(current, season, domestic, international, args.today, notes)
    for note in notes:
        print(note, file=sys.stderr)
    if updated == current:
        print("unchanged")
        return 0
    args.schedule.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.report:
        args.report.write_text(report(current, updated, notes), encoding="utf-8")
    print(digest(updated))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
