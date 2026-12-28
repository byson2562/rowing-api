# JARA results updater

日本ローイング協会（JARA）の大会ページから、指定年度の公開済み決勝結果を収集します。
実行環境は Ruby 3.3 のコンテナに固定し、ホスト側へ Ruby や gem を導入しません。

## ローカル実行

```sh
docker build --tag rowing-api-jara-updater scripts/jara
docker run --rm \
  --volume "$(pwd):/workspace" \
  --workdir /workspace \
  rowing-api-jara-updater --year 2026
```

取得件数が減る更新は、既定でエラーになります。JARA側の訂正などで削除が意図された場合だけ、
GitHub Actionsの手動実行で `allow_deletions` を有効にしてください。

## 漕手の氏名

クルー種目の漕手(シートと氏名)は `frontend/data/crews/<年度>.json` に、結果の行の `id` ごとに書きます。
協会のページに氏名があるのは2022年以降です。身長・体重・カナは取り込みません。
それまであった年の氏名が1件も読めなくなったときは、ページの作りが変わったとみなして止まります。

## 検証

```sh
docker run --rm \
  --entrypoint bundle \
  rowing-api-jara-updater \
  exec ruby /app/test/update_results_test.rb

docker run --rm \
  --volume "$(pwd):/workspace" \
  --workdir /workspace \
  --entrypoint bundle \
  rowing-api-jara-updater \
  exec ruby /app/validate_results.rb
```

## GitHub Actions

`Update JARA Results` は大会期間中は2〜6時間おきに取り込み、差分を main へ直接コミットします。
期間外は週1回、月曜（日本時間）の最初の定期実行で当年度を確認し、差分がある場合だけ
`automation/jara-results-<年度>` ブランチのPull Requestを作成または更新します。

リポジトリの `Settings > Actions > General > Workflow permissions` で、
GitHub ActionsによるPull Requestの作成を許可しておく必要があります。

## 大会日程

`update_schedule.py` は協会の[大会日程ページ](https://www.jara.or.jp/race/current/)を読み、
`frontend/data/schedule.json` を書き換えます(Python の標準ライブラリだけで動きます)。

```sh
python3 scripts/jara/update_schedule.py --today "$(date +%F)" --report /tmp/report.md
python3 -m unittest discover -s scripts/jara/test
```

`Update JARA schedule` が毎週月曜に同じことをして、違いがあれば更新案を `automation/jara-schedule`
ブランチに置き、Issue「大会日程の更新案」で知らせます。main には入れないので、差分を見てマージしてください。
取り込まずに Issue を閉じた案は、中身が変わるまで出し直しません。

- 通称・`category`・ガイド記事は協会のページに無いので、回数と年を除いた大会名で引き継ぎます。
  新しい大会を収録対象にするときは `schedule.json` に手で書きます。
- オンラインの大会は載せません。「中止」「延期」「未定」の行も載せず、Issue に書き出します。
- 表を読めないときは何も書き換えずに失敗します。協会がページの作りを変えたら、ここで気づけます。
- 年度が替わったときは、協会が移動するページへのリンクが残っている記事を Issue に並べます。
