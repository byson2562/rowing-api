#!/usr/bin/env bash
# 大会のない時期の取り込みを週1回(月曜)にするための判定。
# 今週の月曜 0:00 JST より後に、定期実行がすでに1回成功していれば true を出力する。
#
# GitHub の定期実行は混雑で間引かれ、毎時の設定でも1日3〜5回しか動かない。時刻を決め打ちすると
# 当たらないことが多いので、「月曜になって最初に動いた回」で取り込む。失敗したら次の回がやり直す。
#
# 必要な環境変数: GH_TOKEN, GITHUB_REPOSITORY。NOW はテスト用(ISO 8601、省略時は現在)
set -euo pipefail

since="$(python3 - "${NOW:-}" <<'PY'
import datetime, sys
jst = datetime.timezone(datetime.timedelta(hours=9))
now = datetime.datetime.fromisoformat(sys.argv[1].replace("Z", "+00:00")) if sys.argv[1] else datetime.datetime.now(jst)
now = now.astimezone(jst)
monday = (now - datetime.timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
print(monday.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
PY
)"

# 数えられないときは取り込む側に倒す(余分に動いても、差分が無ければ何も起きない)
count="$(gh api -X GET "repos/${GITHUB_REPOSITORY}/actions/workflows/update-jara-results.yml/runs" \
  -f event=schedule -f status=success -f "created=>=${since}" -f per_page=1 \
  --jq '.total_count' 2>/dev/null || echo 0)"
echo "${since} 以降に成功した定期実行: ${count}" >&2
if [[ "${count}" =~ ^[0-9]+$ ]] && (( count > 0 )); then echo true; else echo false; fi
