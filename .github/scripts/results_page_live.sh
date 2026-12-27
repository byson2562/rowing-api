#!/usr/bin/env bash
# 大会ページが本番に出ていて、告知に書いた優勝タイムがすべて載っているかを確かめる。
# 取り込みのコミットから本番に出るまで数分かかるので、載るまで待つ。載らなければ終了コード 1。
#
# 引数: $1 = scripts/x-results.ts --out の JSON
# 環境変数: ATTEMPTS(既定 30)、INTERVAL 秒(既定 30)
set -euo pipefail

pick="$1"
url="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["url"])' "${pick}")"
page="$(mktemp)"
for i in $(seq 1 "${ATTEMPTS:-30}"); do
  if curl -fsSL --max-time 30 -A "Mozilla/5.0 (compatible; deploy-check)" -o "${page}" "${url}" &&
    python3 -c '
import json, sys
html = open(sys.argv[2], encoding="utf-8").read()
missing = [t for t in json.load(open(sys.argv[1]))["times"] if t not in html]
print("未掲載のタイム:", missing)
sys.exit(1 if missing else 0)' "${pick}" "${page}"; then
    echo "本番に掲載済み: ${url}"
    exit 0
  fi
  echo "まだ載っていません(${i}回目)"
  sleep "${INTERVAL:-30}"
done
exit 1
