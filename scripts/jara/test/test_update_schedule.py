"""python3 -m unittest discover -s scripts/jara/test"""
import copy
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import update_schedule as u  # noqa: E402


def row(when, name, place, month=None, span=1, href=None):
    head = f'<td rowspan="{span}">{month}</td>' if month else ""
    link = f'<a href="{href}">{name}</a>' if href else name
    return f"<tr>{head}<td>{when}</td><td>{link}</td><td>{place}</td></tr>"


def page(season, domestic, international=None):
    international = international or [row("8月23日(日)～30日(日)", "世界選手権", "オランダ", "8月")]
    header = "<tr><th>開催期日</th><th>大会名称</th><th>開催地・コース</th></tr>"
    return (
        f'<h1 class="chapter">大会情報</h1><h1 class="title">{season}年度大会日程</h1>'
        f'<div class="panel-heading">国内大会日程</div><table>{header}{"".join(domestic)}</table>'
        f'<div class="panel-heading">国際大会日程</div><table>{header}{"".join(international)}</table>'
    )


TODA = "埼玉県戸田市<br/>サンクジャパン戸田公園「漕艇場」"
ROWS_2026 = [
    row("9日(土)～10日(日)", "第76回全日本社会人ローイング選手権大会", TODA, "5月", 2, "2026society.html"),
    row("23日(土)～24日(日)", "第17回全日本マスターズレガッタ", "石川県津幡町<br/>津幡漕艇競技場"),
    row("4日(木)～7日(日)", "第104回全日本ローイング選手権大会", "東京都江東区<br/>海の森水上競技場", "6月", 1, "2026alljapan.html"),
    row("26日(水)～30日(日)", "第53回全日本大学ローイング選手権大会", TODA, "8月"),
    row("23日(金)～25日(日)", "第67回全日本新人ローイング選手権大会", TODA, "10月"),
    row("23日(火)", "2027バーチャルインドアローイング大会", "オンライン開催", "2027年<br/>2月"),
]
CURRENT = {
    "season": 2026,
    "nextSeasonNote": "2027年度の日程は、日本ローイング協会の発表後に掲載します。",
    "updatedAt": "2026-11-19",
    "competitions": [
        {"name": n, "category": c, "start": s, "end": e, "venue": v, "area": a, "course": k, **more}
        for n, c, s, e, v, a, k, more in [
            ("第76回全日本社会人ローイング選手権大会", "全日本社会人選手権", "2026-05-09", "2026-05-10", "戸田", "埼玉県戸田市", "サンクジャパン戸田公園「漕艇場」", {"url": u.SOURCE + "2026society.html"}),
            ("第104回全日本ローイング選手権大会", "全日本選手権", "2026-06-04", "2026-06-07", "海の森", "東京都江東区", "海の森水上競技場", {"url": u.SOURCE + "2026alljapan.html", "guide": "g"}),
            ("第53回全日本大学ローイング選手権大会", "全日本大学選手権", "2026-08-26", "2026-08-30", "戸田", "埼玉県戸田市", "サンクジャパン戸田公園「漕艇場」", {"alias": "インカレ"}),
            ("第67回全日本新人ローイング選手権大会", "全日本新人選手権", "2026-10-23", "2026-10-25", "戸田", "埼玉県戸田市", "サンクジャパン戸田公園「漕艇場」", {}),
        ]
    ],
    "otherDomestic": [
        {"name": "第17回全日本マスターズレガッタ", "start": "2026-05-23", "end": "2026-05-24", "area": "石川県津幡町", "course": "津幡漕艇競技場"}
    ],
    "international": [{"name": "世界選手権", "start": "2026-08-23", "end": "2026-08-30", "area": "オランダ"}],
}


def update(html, current=CURRENT):
    season, domestic, international, notes = u.parse_page(html)
    return u.build(copy.deepcopy(current), season, domestic, international, "2026-12-28", notes), notes


class ParseDates(unittest.TestCase):
    def test_forms_seen_on_past_pages(self):
        cases = {
            "9日(日)": ("2025-11-09", "2025-11-09"),
            "8日(土)～9日(日)": ("2025-11-08", "2025-11-09"),
            "31日(金)～11/2(日)": ("2025-10-31", "2025-11-02"),
            "27日(土)～8月4日(日)": ("2024-07-27", "2024-08-04"),
            "５日(金)～7日(日)": ("2023-05-05", "2023-05-07"),
            "30日(水)～1月2日(土)": ("2026-12-30", "2027-01-02"),
        }
        for text, (start, end) in cases.items():
            with self.subTest(text):
                self.assertEqual(u.parse_dates(text, int(start[:4]), int(start[5:7])), (start, end, False))

    def test_undecided_or_impossible(self):
        for text in ("未定", "上旬", "31日(金)", "9日(日)～8日(土)"):
            with self.subTest(text):
                self.assertIsNone(u.parse_dates(text, 2026, 11))

    def test_wrong_weekday_is_flagged(self):
        self.assertTrue(u.parse_dates("9日(月)", 2025, 11)[2])


class Update(unittest.TestCase):
    def test_same_page_changes_nothing(self):
        updated, notes = update(page(2026, ROWS_2026))
        self.assertEqual(updated, CURRENT)
        self.assertEqual(notes, [])

    def test_moved_date_keeps_handwritten_fields(self):
        rows = ROWS_2026[:3] + [row("27日(木)～30日(日)", "第53回全日本大学ローイング選手権大会", TODA, "8月")] + ROWS_2026[4:]
        updated, _ = update(page(2026, rows))
        event = updated["competitions"][2]
        self.assertEqual((event["start"], event["alias"], event["category"]), ("2026-08-27", "インカレ", "全日本大学選手権"))
        self.assertEqual(updated["updatedAt"], "2026-12-28")
        self.assertEqual(
            u.changes(CURRENT, updated),
            ["変更: 第53回全日本大学ローイング選手権大会の開始日 2026-08-26 → 2026-08-27"],
        )

    def test_added_and_removed(self):
        rows = [row("9日(土)～10日(日)", "第76回全日本社会人ローイング選手権大会", TODA, "5月", 1, "2026society.html")]
        rows += ROWS_2026[2:] + [row("1日(月)", "新しいレガッタ", TODA, "2027年<br/>3月")]
        updated, _ = update(page(2026, rows))
        found = u.changes(CURRENT, updated)
        self.assertEqual(len(found), 2)
        self.assertTrue(found[0].startswith("追加: 新しいレガッタ(2027-03-01"))
        self.assertTrue(found[1].startswith("表から消えた大会: 第17回"))

    def test_new_season(self):
        rows = [
            row("8日(土)～9日(日)", "第77回全日本社会人ローイング選手権大会", TODA, "5月", 2),
            row("22日(土)～23日(日)", "第18回全日本マスターズレガッタ", "滋賀県大津市<br/>関西みらいローイングセンター"),
            row("3日(木)～6日(日)", "第105回全日本ローイング選手権大会", "滋賀県大津市<br/>関西みらいローイングセンター", "6月"),
            row("22日(金)～24日(日)", "第68回全日本新人ローイング選手権大会", TODA, "10月", 2),
            row("30日(土)", "記念レガッタ", TODA),
            "<tr><td colspan='2'>未定</td><td>スモールボートセレクション</td><td></td></tr>",
        ]
        updated, notes = update(page(2027, rows, [row("1日(日)", "世界選手権", "中国", "8月")]))
        self.assertEqual(updated["season"], 2027)
        self.assertEqual(updated["previousCompetitions"], CURRENT["competitions"])
        self.assertTrue(updated["nextSeasonNote"].startswith("2028年度"))
        all_japan = updated["competitions"][1]
        self.assertEqual((all_japan["category"], all_japan["guide"], all_japan["venue"]), ("全日本選手権", "g", "大津"))
        self.assertTrue(any("全日本大学選手権が表に見つかりません" in n for n in notes))
        self.assertTrue(any("スモールボートセレクション" in n for n in notes))
        # 1年休んだ大会は、次の年度に戻ってきたときに引き当てられる
        updated, _ = update(page(2027, ROWS_2026), updated)
        self.assertIn("インカレ", [c.get("alias") for c in updated["competitions"]])

    def test_cancelled(self):
        rows = ROWS_2026[:4] + [row("23日(金)～25日(日)", "第67回全日本新人ローイング選手権大会<br/>台風のため中止", TODA, "10月")]
        rows += [row("1日(日)", "記念レガッタ", TODA, "11月")]
        updated, notes = update(page(2026, rows))
        self.assertEqual(len(updated["competitions"]), 3)
        self.assertTrue(any("中止・延期" in n for n in notes))

    def test_unreadable_page_is_an_error(self):
        for html in ("<html></html>", page(2026, ROWS_2026[:1]), page(2026, ROWS_2026).replace("5月", "春")):
            with self.assertRaises(u.PageError):
                u.parse_page(html)


if __name__ == "__main__":
    unittest.main()
