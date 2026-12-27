#!/usr/bin/env bash
# 大会日程の更新案を Issue で知らせる。使い方: propose_schedule.sh <report.md> <中身のハッシュ> <branch>
# 同じ中身の案は一度しか出さない(取り込まずに閉じた案を毎週出し直さないため)。
# まだ開いている案があれば、新しい Issue を作らずに中身を差し替える。
set -euo pipefail
report="$1" digest="$2" branch="$3"
title="大会日程の更新案"
number="$(gh issue list --state open --search "in:title ${title}" --json number,title \
  --jq "[.[] | select(.title == \"${title}\")][0].number // empty")"
if [[ -z "${number}" ]]; then
  number="$(basename "$(gh issue create --title "${title}" --body "準備中")")"
fi
url="${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/compare/main...${branch}?quick_pull=1&title=chore%3A+update+the+JARA+schedule&body=Closes+%23${number}"
{
  cat "${report}"
  echo "## 取り込み方"
  echo
  echo "[差分を開いて](${url})、内容がよければプルリクエストを作ってマージする。サイトに反映され、この Issue も閉じる。取り込まないときは Issue を閉じるだけでよい。"
  echo
  echo "<!-- schedule-digest:${digest} -->"
} > "${report}.body"
gh issue edit "${number}" --body-file "${report}.body"
