# ホームに「次の大会」の帯 (2026-10-21)

### 背景
- ホームを「結果のアーカイブ」から「いま何があるか」のメディアに寄せるため、見出し行の下に次の大会を1行で出す。ユーザー提案

### Spec / Plan
- [x] 1. `data/schedule.json`: JARA の大会日程ページから 2026 年度の収録対象4大会(社会人・全日本・インカレ・新人)を転記(category は COMPETITION_CATEGORY_RULES の label)
- [x] 2. `lib/schedule.ts`: 開催中 > 終了して収録前(結果を収録中) > 90日以内の次の大会、の優先で1件を選ぶ。JST のビルド日で判定。`lib/schedule.test.ts`(vitest 9件)
- [x] 3. `app/page.tsx`: 上罫線の1行の帯(ラベル / 大会名 / 日程・会場 / ガイド記事か JARA へのリンク)。カウントダウンは出さない
- [x] 4. design-rules §6 に帯の規定を追記、lint / tsc / vitest / build、コミット。push はユーザー指示待ち

### 判断
- 日程は年4〜5件なので手で転記する(自動取得は作らない)。年度が変わったら schedule.json を更新する
- 静的ビルドのため「あとN日」は出さない。大会終了後は JARA 自動取込の push で再ビルドされ「結果を収録中」→ 収録後は次の大会に切り替わる

### Review
- 帯の表示を dev で desktop 1280 / mobile 375 で確認(「次の大会 第67回全日本新人ローイング選手権大会 10月23日(金)〜25日(日) · 戸田 大会の見かた」)。横はみ出しなし
- `competitionCategoryOf` を results-data.ts から export(収録済み判定に使う)
- 残件: 2027年度の日程が出たら schedule.json を更新。90日より先に大会がない時期は帯が出ない

# 全日本新人ローイング選手権のガイド記事 (2026-10-21)

### 背景
- 第67回全日本新人ローイング選手権大会が 2026-10-23(金)〜25(日) に戸田で開かれる(JARA 大会日程ページで確認)。結果はまだ無いので、大会前に検索される「とは/日程/種目/歴代」のガイド記事を先に出し、インカレと同じ「ハブ記事+年別の結果記事」の型にする
- 収録データ: 2009〜2025年の14大会(2016・2020・2021年は収録なし)、Final A は毎年7種目。大学・高校・社会人・混成クルーが同じ種目で競う

### Spec / Plan
- [x] 1. `lib/articles.ts` に `freshman-championship-guide` を登録(publishedAt 2026-10-21)
- [x] 2. `app/articles/freshman-championship-guide/page.tsx`: 日程・会場・エルゴ基準は静的文言、14大会/7種目/優勝の所属内訳/2025年の優勝と2位差/男子エイト歴代/種目別最速はビルド時集計。`freshman-championship-<年>-results` を自動列挙する受け皿
- [x] 3. 記事の表がグローバルの `table { min-width: 980px }` で 760px 幅からはみ出していたので `articleTable` に `min-w-0 [table-layout:auto]` を足す(既存記事にも効く)
- [x] 4. article-review(yomiyasu → article-proofreader)を回し、事実に関わる指摘は収録データで検証して反映
- [x] 5. サムネイル生成、lint / tsc / build、コミット(first-regatta は含めない)。push はユーザー指示待ち

### 判断
- 出場資格の細則は JARA ページに記載がなく要項PDF参照のため、本文は「大学・高校・社会人・混成が同じ種目で競う(収録データより)」と「シングルスカルのエルゴ基準」だけにした
- 結果記事は大会後(JARA 取込 PR のマージ後)に別途書く

### Review
- `/articles/freshman-championship-guide` を新設。日程・会場・出場資格・エルゴ基準・2026年の8種目は要項PDF(`2026freshman_bulletin.pdf`、2026-08-24付)で裏取りした静的文言、14大会/7種目/優勝の所属内訳(大学72・社会人など16・高校10)/2025年の優勝と2位差/男子エイト歴代(早稲田5・明治4・中央3)/種目別最速はビルド時集計
- article-review: yomiyasu(lint 95→推敲2箇所)→ article-proofreader。校正で直した事実: 2026年は女子エイトを含む8種目(収録データの7種目と分けて記述)、「予選の組み合わせにエルゴ記録を使う」は要項に根拠なしのため削除し「舵手を除く全選手が公式エルゴ記録を提出」に変更、「社会人のクラブや企業チーム」に混成(津幡・鳥取城北混成)が混じるため「社会人のクラブ・企業や混成クルーなど」に変更。推奨から「新人」の定義(要項7(3))、艇の人数の言い回し、日程の重複解消、「例年」、歴代記録の説明、最速タイムの根拠(男子エイト 5:52.49〜6:31.01)を反映
- `articleTable` に `min-w-0 [table-layout:auto]` を追加。グローバルの `table { min-width: 980px }` で記事の表(760px幅)が横にはみ出し、4列目が見えていなかった(既存記事にも効く修正)
- 検証: dev で desktop 1280 / mobile 375、記事内の内部リンク32件が 200、`npx tsc` / lint(既存の img 警告のみ)/ `npm run build` 通過
- 残件: 大会後(10/25以降)に `freshman-championship-2026-results` を書き、タイトル・description・リードの「2026年の日程」を過去形か年なしに直す(latestYear が 2026 になるとフォールバック文と矛盾するため)
# 完全静的サイトへの移行: output: "export" + Cloudflare Workers Static Assets (2026-10-21)

### 背景
- OpenNext の実行時サーバーが負担(Next 15 期限切れで CI 停止、Workers 無料枠の 3MB バンドル上限、`/og` 生成が重なると Worker ごと 503)
- 方針: Next は残し、サーバー実行をやめて `output: "export"` の完全静的サイトにし、Cloudflare の静的配信に乗せる。見た目と URL は変えない
- サーバーで動いていたもの: `app/api/v1/results`(+filters/stats)、`app/og/route.tsx`、`app/feed.xml`、`app/health`、ホームの `permanentRedirect`、`next.config` の `redirects()`

### Spec / Plan
- [x] 1. 検索をクライアント側へ: `lib/results-core.ts`(純粋な絞り込み・集計)と `lib/results-data.ts`(JSON 読み込み+キャッシュ)に分離。検索ページは `useSearchParams` で URL を読み、年 JSON を動的 import で取得して絞り込み・ページング・集計。title/canonical/robots はクライアントで同期。`app/api/` を削除(20f1e28)
- [x] 2. OG 画像をビルド時に生成: `lib/og-targets.ts` で全ページの (title, subtitle) を列挙 → `app/og-manifest.json/route.ts`(force-static)が一覧を書き出し → `scripts/generate-og.mjs` が satori + @resvg/resvg-js で `out/og/<id>.png` を並列生成。`lib/og-image.ts` は `/og/<id>.png` を指す。`public/og-thumb` と `generate-og-thumbs.mjs` は廃止(c70f043)
- [x] 3. 残りの route: `feed.xml` は force-static のまま(ビルドで `out/feed.xml`)、`health` 削除、`next.config` の redirects を `public/_redirects` へ、ホームの旧クエリ救済はクライアント側リダイレクトへ(3aefd50)
- [x] 4. `output: "export"`、`dynamicParams` を false に、`out/` の生成と多バイト URL の確認(1d7b1a6)
- [x] 5. デプロイ先: 既存 Worker `regattanavi` を assets-only に(`wrangler.jsonc` の `main` を外し `assets.directory: out`)。カスタムドメインの設定はそのまま使えるので DNS 変更なし。`@opennextjs/cloudflare` と `open-next.config.ts` を削除。`wrangler deploy --dry-run` で検証(fe44740)
- [x] 6. 検証: build / lint / tsc / vitest、`npx serve out` で配信してホーム・検索・大会・選手・記事・OG を確認、本番とスクリーンショット比較(`wrangler dev` はこの Mac で起動できず、下記)
- [x] 7. Review を追記してコミット(push はしない)

### 判断
- 検索データは `public/` へ複製せず、年ごとの JSON を動的 `import()` でコード分割チャンクとして配る。サーバー側ローダーと同じ `importYear` を共有でき、チャンク名にハッシュが付くので更新時のキャッシュ事故がない
- OG 画像の URL は `/og/<title+subtitle のハッシュ>.png`。ページ側と生成側が同じ `lib/og-targets.ts` を使うので食い違わない
- `_redirects` はクエリ文字列を照合できない(Cloudflare 仕様)ため、ホームの旧フィルタ URL は JS で `/search` へ置換する。301 が必要になれば `run_worker_first` の小さな Worker で対応できる
- 静的エクスポートでは `/search?year=…` ごとの metadata をサーバーで出せない。HTML は固定(title/canonical=/search)、クライアントで従来の規則(年+大会 → /results 配下へ canonical、対応なしは noindex)を適用する
- OG 画像の見出しは 400(Regular)で描く。旧 route は 700 を指定していたが、next/og が Google Fonts から取れたのは Regular だけで、本番と承認済みサムネイルはすべて 400 で描かれていた。太字にしたければ `scripts/generate-og.mjs` の `HEADING_WEIGHT` と `loadFonts` に 700 を足す
- `.next-dev-preview2/`(30MB の dev ビルド成果物)がコミットされていて、`app/api` を消すと古い型定義が tsc を落とすので追跡を外した(6ac883a)

### Review
- **コミット**(ブランチ `claude/static-export-325b81`、main から 6 コミット、未 push): 6ac883a untrack dev build → 20f1e28 検索のクライアント化 → c70f043 OG のビルド時生成 → 3aefd50 redirects/health → 1d7b1a6 output: export → fe44740 Static Assets デプロイ → (本コミット) Review
- **所要時間**: `npm run build` 83〜102 秒(Mac, 8 コア)= next build 約 60〜80 秒(1,978 ページ)+ OG 生成 15〜25 秒
- **OG 画像**: 1,969 枚(種目 788・選手 674・団体 383・大会 69・歴代 23・年 18・固定ページ 9・記事 4・既定 1)、1200×630 PNG、合計 53MB。8 並列で 15〜18 秒。`out/og-manifest.json` の id と `out/og/*.png`、HTML が参照する `/og/*.png` の 3 者が一致することを確認した。`npm run og` 単体なら既存ファイルをスキップし、`--force` で作り直す
- **out/ の中身**: ファイル 13,994(HTML 1,974 / RSC セグメント `.txt` 9,866 / OG 1,969 / その他)、370MB。`wrangler deploy --dry-run` は 15,975 ファイルを読んで成功("No bindings found")。Workers Static Assets の上限は 20,000 ファイル・1 ファイル 25MiB。**セグメント `.txt` が 1 ページあたり約 5 個**つくので、ページが約 1,200 増えると上限に当たる(年 100〜150 ページ増のペースなら数年は余裕)。Next 16 にこれを止める公開オプションは見つからなかった(PPR/segment cache の内部)
- **Workers から外したもの**: OpenNext ランタイム(`@opennextjs/cloudflare`、`open-next.config.ts`、`.open-next/`)、`/api/v1/results`・`/filters`・`/stats`、`/og`(next/og)、`/health`、`next.config` の `redirects()`、ホームの `permanentRedirect`、`initOpenNextCloudflareForDev`。依存に OpenNext は残っていない(package.json / lock とも 0 件)。追加した devDependencies: satori、@resvg/resvg-js、@fontsource/noto-sans-jp(84MB、woff を使う)
- **検証**: lint(既存の no-img-element 警告 1 件のみ)/ tsc / vitest 10 件 すべて通過。`npx serve out -l 8788` で `/`・`/search`・`/results`・`/results/2026`・`/results/2026/第76回全日本社会人ローイング選手権大会`・`/results/2026/第104回…/男子エイト`・`/records`・`/records/男子エイト`・`/athletes`・`/organizations`・`/articles`・`/articles/rowing-glossary`・`/about`・`/feed.xml`・`/sitemap.xml`(1,970 URL)・`/robots.txt`・`/og/default.png`・`/og/<id>.png` が 200、`/nonexistent`・`/api/v1/results`・`/health` が 404。ブラウザで `/search?year=2025&event=男子エイト` は 31 件と 2 つの図、年を外すと全 18 年のチャンクを読み 534 件と優勝タイム推移。`/?year=2025&event=男子エイト` は JS で `/search?…` へ置換。ホーム・大会ページ・検索の見た目は本番(regattanavi.jp)のスクリーンショットと一致(本番ホームには main の新しいコミット 22d6bb8「次の大会」帯と 1201abd 新人選手権記事が載っていて、その 2 点だけ差がある)
- **検索ページの `<head>`**: Next は静的 HTML の metadata を hydration 後にもう一度 `<head>` へ流し込むため、一度 DOM を書き換えるだけでは既定値に戻る。MutationObserver で `<head>` を監視して当て直し、重複した canonical/robots は 1 つに畳む。`?year=2025&competition=第103回…` で canonical が `/results/2025/第103回…`、`?year=2025&event=男子エイト` で noindex・canonical なし、`/search` 単体で canonical `/search` になることを確認。JS 実行前の HTML は常に「title 既定・canonical /search」なので、Google が JS を実行しない場合は旧サーバー版より弱い
- **できなかったこと**: `wrangler dev` がこの Mac では `spawn EBADF`(wrangler 4.151.3 同梱 esbuild の同期サービス起動)で落ち、サンドボックス外・ターミナル・main 付きの設定でも同じだったため、`_redirects`(9 ルール、`wrangler dev` は "Parsed 9 valid redirect rules" まで出る)と `html_handling` の実挙動は未確認。`/results/2026/`(末尾スラッシュ)→ 307、`/rowing-results` → 301 `/about`、多バイトの `/records/男子舵手なしペア` → 301 は**本番切替直後に curl で確認する**こと。Playwright の e2e(`tests/e2e/*.spec.ts`)は `/api/v1` をモックし `/` を検索ページとして開く古い前提のままで、今回は触っていない(CI でも走っていない)
- **本番切替の手順**(人が実行): (1) main の 22d6bb8・1201abd をこのブランチへ取り込む(`frontend/app/page.tsx` と `lib/articles.ts` が触れ合うので衝突を確認)→ (2) `cd frontend && npm ci && npm run build && npx wrangler deploy --dry-run` → (3) main へマージして push すると `.github/workflows/deploy-cloudflare.yml` が `npm run build` → `npx wrangler deploy` を実行する。手で流すなら `cd frontend && npm run cf:deploy`。Worker 名 `regattanavi`・カスタムドメイン regattanavi.jp は同じ設定を使うので **DNS・ルートの変更は不要**。初回は約 16,000 ファイル(370MB)のアップロードで数分かかる(2 回目以降は差分のみ)→ (4) 切替後に `curl -I` で `/`、`/results/2026/`、`/rowing-results`、`/records/%E7%94%B7%E5%AD%90%E8%88%B5%E6%89%8B%E3%81%AA%E3%81%97%E3%83%9A%E3%82%A2`、`/og/default.png`、`/feed.xml` を確認し、X の Card Validator か Slack で大会ページの OG 画像が出ることを見る → (5) Cloudflare ダッシュボードの Worker に古い OpenNext のバージョンが残っても害はないが、`observability` の設定が消えるのでログは Static Assets のアナリティクスで見る
- **切替結果(2026-10-21)**: 上記 (1)〜(4) を実施。main へ `--no-ff` マージ(0880faf、`lib/results-data.ts` は branch 側+`competitionCategoryOf` の再エクスポート、`tasks/todo.md` は両節を保持)。ローカルで `npm ci` → lint(warning 1 のみ)→ tsc → vitest 19 件 → `npm run build`(OG 1,971 枚生成、out/ 14,003 ファイル)→ `wrangler deploy --dry-run`(15,986 assets 読込)まで通してから push。途中で直したもの: 新人ガイドの `ogImages("…", "…")` 旧シグネチャ(ビルド時生成では `lib/og-targets.ts` の `ARTICLE_OG` に無い画像は作られないので、エントリを足して `ogImages(articleOg(meta))` に揃えた、695bad0)。ローカル固有の障害: 残っていた `.open-next/` が lint を、古い `.next-build/.next-dev` の validator.ts が tsc を落としていたので削除。GitHub Actions run 39611986237 は 9,901 assets をアップロードして成功。切替後の curl: `/` 200、`/results/2026/` → 307 `/results/2026`、`/about/` → 307、`/rowing-results` → 301 `/about`、`/support` → 301 `/sponsor`、多バイトの `/records/男子舵手なしペア` → 301 `/records/男子ペア`、`/og/default.png` と記事の og:image 200 image/png、`/feed.xml`・`/sitemap.xml` 200、`/search?year=2025` 200、`/api/v1/results`・`/no-such-page`・`/_redirects` は 404(404.html)。server: cloudflare。**未コミットの `app/articles/first-regatta/`(WIP)も同じ `ogImages` 旧シグネチャのままなので、仕上げるときに `articleOg` 方式へ直すこと**(ローカル build を通すため一時的に stash して戻した)
- **戻し方**: main を fe44740 の前(0c83385)へ戻して push すれば旧 workflow が OpenNext でデプロイし直す(Worker 名が同じなので上書きされる)


# デザインシステム刷新: 日経ビジュアルデータ寄りへ (2026-10-20)

### 背景
- 7月のフラット化は業務UI寄り。ユーザーは「業務っぽくないメディア寄り」を希望し、3方向モック(日経ビジュアルデータ / 北欧暮らしの道具店 / note)から日経寄りを選択
- 決定: 順位バッジは青・灰(金銀銅廃止) / 主ボタンは墨色ソリッド / Noto Sans JP に一本化(Inter廃止)
- 計画の詳細は ~/.claude/plans/sequential-hugging-spark.md(承認済み)。単一ソースは docs/design-rules.md

### Spec / Plan
- [x] Phase 1: globals.css の :root / @theme・表・見出し既定、layout.tsx のフォント、button-classes、design-rules §1〜§6 とスキル要約を新仕様へ(1コミット)
- [x] Phase 2: SiteHeader(3列・中央に「データで見るボート」)、フッター、.site-container 1200px、.hero h1 38px(1コミット)
- [x] Phase 3a: 選手ページ(統計dl + 順位の推移の図)
- [x] Phase 3b: 大会ページ(760px一段組 + 2位との差の横棒図、rankBadgeClass を青・灰へ)
- [x] Phase 3c: ホーム(記事3列+小さな図、2列リスト)
- [x] Phase 3d: 検索ページ(箱・影の撤去、Recharts配色、墨ボタン)
- [x] Phase 3e: 記事(一覧の行化、本文h2の左ボーダー撤去、棒グラフ単色)
- [x] Phase 3f: 団体・歴代・年一覧・種目ページ(.static-*/.org-*、🥇→バッジ)
- [x] Phase 3g: LP系(lp-classes の箱撤去、フォーム)
- [x] Phase 4: OG画像を白地・墨見出しへ、サムネイル再生成
- [x] Phase 5: design-rules §1 対応表更新、lint/build、Review 追記。push はユーザー指示待ち

### 判断
- 大会ページの結論型見出し(「早稲田が連覇…」)は人が書くもの。69大会ぶんは生成できないので h1 は正式名のまま
- `first-regatta` 記事(作業中・未コミット)には触れない

### Review
- Phase 1(46e9a8e): トークン差し替え。墨 #1f1f1f・罫線 #dcdcdc・データの青 #1d5fbf・灰青 #b9c7dc、`--text-body` / `--meta` / `--border-strong` 追加、radius 0/4px、影はリングのみ、Noto Sans JP 一本化(Inter 廃止)、表のヘッダ地と sticky を廃止、見出しのアクセント棒を廃止。design-rules §1〜§8 とスキル要約を書き換え
- Phase 2(c8ffb18): ヘッダーを3列(ワードマーク / データで見るボート / 13px ナビ)に、青いロゴをヘッダーから外した。コンテナ 1200px・h1 38px・ヒーローの箱を廃止
- Phase 3a(fe3e9ce): 選手ページを 760px 一段組に。統計 dl、Final A の順位の推移(CSS グリッドの図 `rank-timeline.tsx`)、出場レース表。順位バッジを青/灰青/薄灰へ(`rankBadgeClass`)
- Phase 3b(1574197): 大会ページを 760px 一段組に。入口帯と優勝一覧表を「優勝クルーと2位との差」の横棒図(`gap-bars.tsx`、85パーセンタイルの物差し)に統合
- Phase 3c(e153dfe): ホームを記事3列+小さな図(`home-figures.tsx`、集計は `lib/univ-championship.ts`)+2列リストに。最新結果テーブル・検索ボックス・見出しアイコンを廃止
- Phase 3d(c3400f0): 検索ページの箱・影・pill を撤去。Recharts を青/灰青/灰グリッドに、金色系列を廃止、主ボタンを墨に
- Phase 3e(7ffa01c): 記事一覧を行に、本文 760px、棒グラフ単色、用語集 SVG をトークン色に、lpFadeUp 廃止
- Phase 3f(61e8cbc): 団体ページのメダルカード(🥇🥈🥉)を統計 dl に、歴代・種目ページの順位をバッジに。未使用の EmptyState / PageTitle を削除
- Phase 3g(a37d371): LP の箱・見出しアイコン・固有色を撤去、フォームを新規定に
- Phase 4: OG 画像を白地・墨の見出し・左揃え・青の短い罫線に。記事サムネイル4枚を再生成(first-regatta は未コミット記事なので除外)。about のプレビュー画像を新デザインの検索画面で撮り直し(Playwright、1280×1060)
- 検証: 各ページで desktop 1280 / mobile 375 のスクリーンショット、`scrollWidth === clientWidth`、computed style で Noto Sans JP・バッジ色を実測。`npm run lint` は既存の no-img-element 警告のみ、`npm run build` exit 0
- 残件: `first-regatta` 記事と `articles.ts` のそのエントリは未コミットのまま。push はユーザー指示待ち

# 大会結果ページのA案実装(入口帯+優勝一覧) (2026-10-15)

### 背景
- Designアーティファクトで出した3案のうち、A案(箱根駅伝公式「過去の記録」の入口を帯にし、先頭に優勝クルー一覧、種目別は2列の小さな表)をユーザーが選択
- 対象は `/results/[year]/[competition]` の大会ページ。年度一覧・年ページ・種目ページは今回触らない

### Spec / Plan
- [x] 1. `lib/results-data.ts` に大会名から「第N回」と同時開催の後続名を除いた系列キーと、前年同大会のFinal A優勝団体を引く関数を足す
- [x] 2. 見出しは正式名の先頭セグメント(「第53回全日本大学ローイング選手権大会」)を h1 に、同時開催名は副題へ下げる。metadata/JSON-LD の正式名は変えない
- [x] 3. 入口帯(優勝クルー N種目 / 種目別の結果 Mクルー / 前年からの連覇 J種目 + 記録検索ボタン)をヘアライン区切りで置く。前年データが無い大会は連覇の代わりに収録件数を出す
- [x] 4. 「優勝クルー一覧」表(種目 / 優勝 / タイム / 2位との差 / 前年優勝+連覇チップ)を先頭に置く。`static-table` を使いモバイルはカード積み
- [x] 5. 「種目別の結果」は md 以上で2列の小さな表(順位バッジ / クルー / タイム / 1位との差)。Xシェアは種目ごとではなくページに1つ
- [x] 6. クラス文字列は `components/results/results-classes.ts` に集約し、色は rn-* トークンと既存の順位バッジ色だけを使う
- [x] 7. dev サーバーで desktop(1280)/mobile(375) のスクリーンショットを撮り、design-rules §9 の一覧と突き合わせる
- [x] 8. lint / build を通してコミット(push はユーザー指示待ち)

### 判断
- 開催日・会場は収録データに無いので出さない(§9-10 実データのみ)
- タイム表記は既存の `time_display` のまま。表記変更はサイト全体の判断なので別タスク

### Review
- `/results/[year]/[competition]` を A案に組み替えた。h1 は正式名の先頭セグメント、同時開催名は副題。入口帯(優勝クルー / 種目別の結果 / 前年からの連覇 or 収録件数 + 記録検索ボタン)、優勝クルー一覧(2位との差・前年優勝・連覇チップ)、2列の種目別小テーブル(順位バッジ・1位との差)
- `lib/results-data.ts` に `competitionSeriesKey` / `splitCompetitionName` / `previousYearWinners` を追加。系列が追えない大会は前年列と連覇を出さない
- クラスは `components/results/results-classes.ts` に集約。グローバルの `table { min-width: 980px; table-layout: fixed }` が2列グリッドをはみ出させたので、小テーブル側で打ち消した
- localhost:5175 で desktop 1280 / mobile 375 を実測: 横はみ出しなし(scrollWidth=viewport)、入口帯は md 以上で 1.2fr 1fr 1fr auto・モバイルは3列+全幅ボタン、優勝一覧はモバイルでカード積み
- §9 点検: 1〜12 すべて確認。直したのは 2位との差の接戦2件にアクセント色を使っていた点(§2 の1画面1箇所に反して2箇所)→ 太字のみに変更、クルー名リンクが 12px だった点 → 13px。ほかは該当なし。influence のある常時影はテーブルヘッダの既存ヘアラインのみ
- `npm run lint` は既存の no-img-element 警告のみ、`next build` exit 0、`tsc --noEmit` ok。X シェアは種目ごと15個からページ1個に減らした
- タイム表記(`time_display`)と年度一覧・年ページ・種目ページは今回触っていない。push はユーザー指示待ち

# インカレ2026 結果記事の新設とガイドのハブ化 (2026-10-15)

### 背景
- Search Console 90日: `/articles/university-championship-guide` が表示14,328(全体の約60%)・順位7.5なのにCTR 1.4%。文面が開催予告のままで、大会後の「結果」需要と合っていない
- 2026年インカレの結果146件は `frontend/data/results/2026.json` に取込済み

### Spec / Plan
- [x] 1. 結果記事 `/articles/university-championship-2026-results` を新設する。13種目(JO除く)のFinal A優勝校・タイム・2位との差、男女エイトのFinal A全着順、学校別の金メダル数、前年からの優勝校の入れ替わりをビルド時に `2026.json` から集計する
- [x] 2. 記事タイトルは「インカレ ボート 2026」「インカレ ローイング 2026」「ボート インカレ 2026」を狙う。description は結果訴求にする
- [x] 3. 既存ガイドは title/description から「2026」を外し、開催予告の文言を通年の説明に直す。優勝校テーブルと見出しは収録データの最新年を自動で拾う。「見どころ」節を「年別の結果記事」節に置き換え、`university-championship-<年>-results` の記事を自動で並べる
- [x] 4. 結果記事 → ガイド・勢力図記事・`/results/2026/<大会>`・優勝選手の選手ページ、ガイド → 結果記事 の内部リンクを張る
- [x] 5. article-review スキル(yomiyasu推敲 → article-proofreader校正)を回す
- [x] 6. article-thumbnails で新記事とガイドのサムネイルを再生成し、lint/build を通す
- [x] 7. 自分の変更だけをコミットする(作業中の `first-regatta` 記事と `articles.ts` のそのエントリは含めない)。push はユーザー指示待ち

### 判断
- 既存ガイドを書き換えず別記事にする理由: 大会前(日程・種目)と大会後(結果)で検索意図が違う。年別記事を毎年足し、ガイドは年を外したハブとして順位資産を残す
- カニバリ対策: ガイドの title から年を外し、冒頭から結果記事へリンクする

### Review
- `/articles/university-championship-2026-results` を新設。13種目の優勝校・タイム・2位との差・前年優勝校、男女エイトのFinal A全着順、学校別金メダル数、シングルスカルの優勝者を `2026.json` からビルド時に集計する
- ガイドは title/description から年を外し、最新年の優勝校テーブル・男子エイト歴代優勝・女子エイトの文を収録データから自動で拾う。`university-championship-<年>-results` の記事は registry から正規表現で拾って「年別の結果記事」に並べる
- article-review: yomiyasu(lint 100/98、stance=説明)→ article-proofreader の順で実施。校正で見つかった事実誤り(立命館 女子舵手つきフォアは2018年から9大会連続、2021年合併開催の日大の順位、ガイドの「大学のクルーだけ」の矛盾など)はデータで検証して修正した
- サムネイル2枚を再生成(1200×630)。`npm run lint` は既存の `no-img-element` 警告のみ、`npm run build` は exit 0(静的1984ページ)。localhost:5175 で両記事の表示と内部リンク(全200)を確認
- `first-regatta` 記事と `articles.ts` のそのエントリはコミットに含めていない。push は未実施(ユーザー指示待ち)
- 校正者の推奨項目(「私」vs「筆者」、Final A の説明追加、時刻表記 6:01.26 の統一、2027年の注目点の段落など)は未適用。ユーザー判断待ち

# Next.js一本化 (DBレス化) タスク

## GitHub Actions PR作成権限 Terraform化 (2026-07-17)

### Spec / Plan
- [x] 1. AWS用Terraformとはstate・provider認証を分離し、`infra/github`でGitHubリポジトリ設定を管理する
- [x] 2. `GITHUB_TOKEN`の既定権限はreadのまま、ActionsによるPull Request作成・承認設定だけを有効化する
- [x] 3. owner/repositoryを変数化し、認証・plan/apply・import手順をREADMEへ記載する
- [x] 4. `terraform fmt -check`、`terraform init`、`terraform validate`で定義を検証する

### Review
- AWS用の`infra/ec2`とは分離し、`infra/github`にGitHub Provider 6.xの独立構成を追加した。`terraform init`で6.13.0を選択し、lock fileを保存した。
- `github_workflow_repository_permissions`で`default_workflow_permissions = "read"`を維持しつつ、`can_approve_pull_request_reviews = true`を設定した。GitHub UI上の「ActionsによるPull Requestの作成と承認を許可」に対応する。
- owner/repositoryは変数化し、既定値を`byson2562/rowing-api`とした。tokenをstateやtfvarsへ保存しない`GITHUB_TOKEN`認証、plan/apply、既存stateからのimport方法をREADMEへ記載した。
- `terraform fmt -check -recursive infra/github`、`terraform -chdir=infra/github init -backend=false`、`terraform -chdir=infra/github validate`が成功。provider schemaでも対象3属性の型と利用可否を確認した。
- 実リポジトリへのplan/applyはAdministration権限付きtokenが必要なため未実施。定義の適用時に実施する。

## JARA大会結果 自動更新ワークフロー (2026-07-17)

### Spec / Plan
- [x] 1. Ruby 3.3コンテナでJARA当年度ページを巡回し、既存収録範囲の公開済みFinal A/B完走結果を取得する
- [x] 2. 既存レコードのIDを自然キーで保持し、新規レコードだけを全年度最大IDの続番で追加する
- [x] 3. 取得件数の減少、取得失敗、重複、必須項目不備、index不整合がある場合はファイル更新・PR作成を停止する
- [x] 4. 当年度JSON、`index.json`、新年度の静的import caseを一括生成し、2027年以降も同じ処理で更新可能にする
- [x] 5. GitHub Actionsを毎日21:00 JSTに実行し、差分がある場合のみ自動更新ブランチへcommit/pushしてPRを作成・更新する
- [x] 6. fixtureによる正常系・異常系、2026公式データの冪等再実行、全データ検証、workflow構文、frontend buildを確認する

### Operational specification
- 自動更新対象: 全日本選手権、全日本大学選手権（併催大会を含む）、全日本新人選手権
- 更新方式: 当年度の公式結果を再収集し、既存自然キーのIDを維持した完全スナップショットとして年度JSONを再生成する
- 安全弁: 既存年度より取得件数が減る更新は既定で拒否し、手動実行時のみ明示的な許可で解除可能にする
- 反映方式: Actionsが作成したPRを人が確認・マージし、既存の`main` pushデプロイCIで本番反映する
- 定期実行で結果未公開の新年度は変更なしで正常終了し、空の年度JSONは作成しない

### Review
- `.github/workflows/update-jara-results.yml` を追加。毎日21:00 JSTの定期実行と年度・削除許可を指定できる手動実行に対応し、生成差分がある場合だけ年度別の自動更新PRを作成・更新する。
- `scripts/jara/` にRuby 3.3固定のマルチステージDocker環境、JARA収集・安定ID生成、全年度データ検証、fixtureテスト、運用READMEを追加した。ホスト側のRuby環境は使用しない。
- 正常更新・冪等性・同件数でも自然キーが消える更新の拒否・明示許可時の削除・未公開新年度・ID重複をテストし、5 runs / 27 assertions / failure 0で成功した。
- JARA公式2026年度ページへコンテナから実通信し、対象大会2件・種目20ページ・Final A/B 31レース・完走162件を確認。既存データへの追加0件、生成差分なしとなり、冪等性を確認した。
- 全年度検証は2009〜2026年・5,408件・最大ID 5,733で成功。`index.json`、静的import年度、必須項目、ID・自然キーの一意性を確認した。
- `actionlint 1.7.7` によるWorkflow構文検証と、frontendコンテナでの`npm run lint && npm run build`が成功。lintは既存の`no-img-element` warningのみ。
- 運用開始前にGitHubの`Settings > Actions > General > Workflow permissions`で、ActionsによるPull Request作成を許可する必要がある。

## 2026年度大会データ取込 (2026-07-17)

### Spec / Plan
- [x] 1. 日本ローイング協会の2026年度大会ページを起点に、公開済み大会のレース結果リンクを収集する
- [x] 2. 各種目ページから Final A / Final B（旧表記: 決勝 / 順決 / 順位決定）の完走結果を抽出する
- [x] 3. 既存データと同じ必須項目・団体名名寄せ・タイム変換を適用し、安定した連番IDで `frontend/data/results/2026.json` を生成する
- [x] 4. `frontend/data/results/index.json` と年度別動的import対象へ2026年を追加する
- [x] 5. JSON構造、必須項目、ID/レース行の重複、公式ページとの標本一致、lint/buildを検証する

### Import specification
- Source: `https://www.jara.or.jp/race/current/index.html` および同ページから辿れる大会・種目別レース結果ページ
- Scope: 過年度と同じ全日本選手権・全日本大学選手権（併催大会を含む）・全日本新人選手権のうち、2026年度ページ上で結果が公開され、Final A / Final Bに該当するレース。未開催・結果未掲載大会は後日の再実行で追加する
- Record key: `year, competition_name, event_name, final_group, crew_name, organization, rank`
- Time: 最終計時を秒へ変換し、表示値は既存互換の `MM:SS:CC` とする
- Safety: 同じ入力から同じ並び・IDを生成し、再実行で重複を増やさない

### Review
- リポジトリ上の取込スクリプトは変更せず、Ruby 3.3コンテナから日本ローイング協会の2026年度ページを巡回した。
- 2026-07-17時点で既存収録範囲の結果公開済み大会は「第104回全日本ローイング選手権大会」のみ。20種目リンク・Final A/B 31レースを確認し、計時のある完走結果162行を `frontend/data/results/2026.json` へ追加した。
- 公式上は164順位行あるが、仙台大学の女子舵手つきフォア Final A 6位と女子エイト Final A 5位はゴールタイムが空欄のため、既存仕様どおり取込対象外とした。
- 2026年度IDは5572〜5733。全年度合計は5,408行。必須項目、型、年度、Final区分、正の順位・タイム、全年度ID重複、2026年度自然キー重複、index集計一致を検証済み。
- 公式との標本照合: 男子シングルスカル Final A 1位は永坂 日鼓（東レ滋賀）、07:13:94 / 433.94秒で一致。
- コンテナで `npm run lint && npm run build` 成功。lintは既存の `no-img-element` warningのみ。buildで `/results/2026` と第104回全日本選手権ページの静的生成を確認した。
- 一時起動したコンテナで `/api/v1/results?year=2026&per_page=1` の `pagination.total_count=162`、filtersの2026年・大会名、`/results/2026` のHTTP成功を確認した。

## Plan
- [x] 1. Next.js API Routeで `/api/v1/results` `/api/v1/results/filters` `/api/v1/results/stats` を実装する
- [x] 2. 既存フロント (`/Users/tnakamura/git/rowing-api/frontend/app/page.tsx`) のAPI参照を同一オリジン `/api` 前提に統一する
- [x] 3. ローカル compose から backend 依存を外し、frontend 単体で起動できるようにする
- [x] 4. 本番 compose/Caddy から backend 依存を外し、caddy -> frontend のみで配信する
- [x] 5. CI/CD を frontend image build/deploy のみに簡素化する
- [x] 6. ビルドと型チェックで動作確認し、レビュー結果を記録する

## Review
- `npm ci` 実行時に `getaddrinfo ENOTFOUND registry.npmjs.org` で失敗（実行環境のネットワーク制限）。
- そのため `npm run build` / `npm run lint` はこの環境では未実施。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml config` は成功（構文OK）。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.prod.yml config` は成功（未設定環境変数の warning のみ）。
- `docker compose run --rm frontend sh -lc \"npm install && npm run lint && npm run build\"` は成功。
- ESLint は warning のみ（`@next/next/no-img-element`、対象: `/Users/tnakamura/git/rowing-api/frontend/app/og/route.tsx`, `/Users/tnakamura/git/rowing-api/frontend/app/rowing-results/page.tsx`）。

## CC-SDD 改善 (2026-02-28)

### Spec
- [x] 1. 同一クエリの計算を避けるため、`results-data.ts` にAPI向けメモ化レイヤを追加する（短TTL）
- [x] 2. `/api/v1/results*` のレスポンスに `Cache-Control` ヘッダを追加し、短時間再利用を有効化する
- [ ] 3. frontendコンテナで build + e2e を再実行し、動作回帰がないことを確認する

### Review
- `docker compose run --rm frontend sh -lc "npm install && npm run build"` は成功。
- `docker compose run --rm frontend sh -lc "npm install && npm run e2e"` はブラウザ未インストールで失敗。
- `docker compose run --rm frontend sh -lc "npm install && npx playwright install --with-deps chromium && npm run e2e"` は apt 署名検証エラーで失敗。
- `docker compose run --rm frontend sh -lc "npm install && npx playwright install chromium && npm run e2e"` は `ENOSPC`（Playwright Chromium ダウンロード時のディスク不足）で失敗。

## ローイング団体向けヒアリング項目整理 (2026-03-01)

### Plan
- [x] 1. 既存会話で合意したヒアリング項目を `tasks/` 配下に保存する
- [x] 2. 30分で運用できる進行順（現状把握/課題深掘り/意向確認）に構成する
- [x] 3. 金額ヒアリングと導入判断に必要な確認項目（決裁者/予算時期/障壁）を追加する

### Review
- `tasks/hearing-script.md` を新規作成し、30分想定の質問項目を固定化した。
- 既存の相談内容をベースに、収益化判断に直結する追加質問（頻度・工数、既存支出、意思決定、導入障壁）を追記した。

## ヒアリング背景の明確化 (2026-03-01)

### Plan
- [x] 1. ユーザーの実績（早稲田大学漕艇部マネージャー経験）をヒアリング台本へ反映する
- [x] 2. 学連幹部（水路部長）経験から見た「団体共通課題」の前提を台本へ反映する
- [x] 3. ヒアリング開始時に使う導入トークと初期仮説を `tasks/hearing-script.md` に追加する

### Review
- `tasks/hearing-script.md` に「ヒアリング導入トーク（信頼形成）」を追加した。
- 「共通課題の初期仮説」を追加し、早稲田固有ではない横断課題の検証目的を明文化した。
- 運用ルールに「冒頭30秒で背景説明を行う」手順を追記した。

## LPデザインレビュー反映 (2026-03-01)

### Plan
- [x] 1. LPヒーローのメトリクスを固定値からデータ連動へ変更する（件数/対象期間/対象大会数）
- [x] 2. LPの見出し階層と余白を調整して、セクション構造を視認しやすくする
- [x] 3. SP表示でFVの縦伸びを抑え、CTA到達性を改善する（メトリクスの2カラム化）
- [x] 4. 変更後にfrontendコンテナで lint と build を実行し、結果をReviewに記録する

### Review
- `frontend/lib/results-data.ts` に `getDatasetSummary()` を追加し、件数・最小年度・最大年度・大会カテゴリ数を取得可能にした。
- `frontend/app/rowing-results/page.tsx` でヒーローメトリクスの固定値を動的値へ置換した（収録レース/対象期間/対象大会）。
- `frontend/app/globals.css` で `h2` と `h3` のコントラストを強化し、LPセクション間隔を調整した。
- SP向けにヒーローメトリクスを2カラム化し、3つ目カードを全幅にしてFVの縦伸びを抑えた。
- `frontend/public/icons/*.svg` を追加し、主な特徴の見出しアイコンを絵文字からローカルSVGへ置換した。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm install && npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## LPモダン化 (2026-03-01)

### Plan
- [x] 1. FVを1メッセージ+1CTAへ簡素化し、要点情報を別帯に再配置する
- [x] 2. カードの情報階層を作るため、主カードを強調し他カードを抑える
- [x] 3. 配色とモーションを整理し、青系2トーン中心の軽い表現に寄せる
- [x] 4. frontendコンテナで lint/build を実行して回帰を確認する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/rowing-results/page.tsx` のFVを簡素化し、CTAを主ボタン1つに整理した。
- タグ/メトリクスを `lp-hero-strip` としてFV下へ分離し、ヒーローの初見可読性を優先した。
- `lp-value-card-primary` を追加し、主な特徴の1枚目のみ強調するデザインに変更した。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css` で配色を青系2トーン中心へ整理し、装飾的なオーブ/浮遊アニメーションを削除した。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## 検索画面デザイナーレビュー反映 (2026-03-01)

### Plan
- [x] 1. フィルターを主要条件/詳細条件の2段に分割し、操作順を明確化する
- [x] 2. グラフの主従をつけるため、主要グラフを強調したレイアウトに変更する
- [x] 3. ローディング表示とテーブル下部余白を調整し、閲覧体験を軽くする
- [x] 4. ヘッダーのトーンをLPと揃え、ブランド一貫性を改善する
- [x] 5. frontendコンテナで lint/build を実行して回帰確認する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` で `hero-kicker` を追加し、ヘッダーの文脈を補強した。
- フィルター群を `filters-primary`（年/大会カテゴリ/大会名/種目）と `filters-secondary`（Final/順位/団体/団体区分）に分割した。
- 3つのグラフを `12カラム` 構成に変更し、メダル数グラフを `chart-card-primary` として横幅を広げた。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css` でローディングオーバーレイを軽量化し、テーブル見出し/ページャーに区切り線と余白を追加した。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## COOレビュー主要指摘 1-3 対応 (2026-03-01)

### Plan
- [x] 1. North Star KPIをLP/検索画面に明記する
- [x] 2. GAイベントを強化し、運用判断に必要なイベントを送信する
- [x] 3. データ更新SLA（更新方針）をLP/検索画面に表示する
- [x] 4. frontendコンテナで lint/build を実行し回帰がないことを確認する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` に `North Star KPI` と `データ更新方針` の運用情報カードを追加。
- `/Users/tnakamura/git/rowing-api/frontend/app/rowing-results/page.tsx` のデータ概要へ `North Star KPI` と `更新SLA` を追記。
- `/Users/tnakamura/git/rowing-api/frontend/app/layout.tsx` で GA 計測を拡張し、`filter_apply` と `rowingapi_analytics_event` のカスタムイベント受信を追加。
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` から `search_results_loaded` / `no_data_view` を送信し、チャート・結果行クリックに `chart_interaction` / `result_open` を付与。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## 検索画面 業務UI改善 (P1-P3) (2026-03-02)

### Plan
- [x] 1. `winner-trend-card` の適用先を修正し、優勝タイム推移カードに専用スタイルが正しく当たるようにする（P1）
- [x] 2. チャートカードのモバイル時レイアウト指定をカード種別で明示し、幅/高さ制御の意図を固定する（P2）
- [x] 3. 主要フィルター（primary）を視覚的に強調し、業務UIとしての初手操作を明確化する（P3）
- [x] 4. frontendコンテナで lint/build を実行して回帰確認し、Reviewへ記録する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` で `winner-trend-card` を優勝タイム推移カードへ移し、金メダルカードには `medal-chart-card` を付与した。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css` で `nth-child` 依存をやめ、`.winner-trend-card` への明示指定へ変更。モバイル時の `.medal-chart-card` / `.winner-trend-card` 幅・高さ制御を分離した。
- フィルターに `主要条件` / `詳細条件` の見出しを追加し、primary側のみ背景トーンと枠線で視覚強調した。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## GA計測改善（検索KPI/フィルター） (2026-03-04)

### Plan
- [x] 1. 既存の `filter_interaction` / `filter_apply` の発火経路を整理し、DOM委譲依存を減らす
- [x] 2. 検索実行のKPIイベント（`search_execution`）を追加し、初期表示を除外した計測へ変更する
- [x] 3. `search_results_loaded` の送信条件を見直し、検索文脈（active filter有無）を付与する
- [x] 4. frontendコンテナで lint/build を実行して回帰確認し、Reviewへ記録する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/layout.tsx` から `change/click` ベースのフィルターDOM委譲イベントを削除し、重複・欠損の原因を低減した。
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` で各フィルター操作（select, tab, quick filter, clear, chip clear, organization選択）ごとに `filter_interaction` / `filter_apply` を明示送信するように変更した。
- `search_results_loaded` に `search_context`（`initial` / `filtered`）を追加した。
- `search_execution` を追加し、`activeFilters > 0 && page === 1` の条件でクエリ単位1回/セッションのみ送信するようにした（`sessionStorage` で重複抑止）。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## 検索画面フィルターUI調整（詳細条件の初期折りたたみ） (2026-03-05)

### Plan
- [x] 1. 検索画面のフィルター構成を確認し、主要/詳細のDOM構造を把握する
- [x] 2. 詳細条件をデフォルト折りたたみに変更し、主要条件側は見出し装飾なしの入力群へ簡素化する
- [x] 3. E2Eテスト（filter-selects）を新UIに合わせて更新する
- [x] 4. frontendコンテナで lint/build を実行し、回帰がないことを確認する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx` に `showAdvancedFilters` state を追加し、詳細条件はトグル操作で表示する構成に変更した（初期値 `false`）。
- 主要条件ブロックから見出し/装飾を外し、条件入力のみの表示に変更した。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css` に `advanced-filter-toggle` スタイルを追加した。
- `/Users/tnakamura/git/rowing-api/frontend/tests/e2e/filter-selects.spec.ts` で、詳細条件操作前にトグルを開く手順を追加した。
- `docker compose -f /Users/tnakamura/git/rowing-api/docker-compose.yml run --rm frontend sh -lc "npm run lint && npm run build"` は成功（`no-img-element` warning のみ）。

## UIUXレビュー指摘1〜8の修正 (2026-07-16)

### Plan
- [x] 1. 種目名の表記ゆれ（舵手つき/付き/付・クォ/クオ）をデータ読み込み時に名寄せする
- [x] 2. タイム表記を慣例形式 m:ss.cc（例 6:12.08）へ統一する（time_display再生成＋ツールチップ）
- [x] 3. 性別切替時に矛盾する種目フィルタを自動解除し、セレクト表示と適用フィルタの不整合を解消する（0件トラップ対策：0件時のクリアボタンも追加）
- [x] 4. フィルタ状態（filters/page/per_page）をURLクエリと双方向同期する
- [x] 5. フィルタ直下に「該当N件の結果へ移動」リンクを追加し、モバイルではグラフをデフォルト折りたたみにする
- [x] 6. 優勝タイム推移のY軸をデータ範囲にフィットさせ、単年時は平均タイム＋案内文の表示に変更する
- [x] 7. 団体コンボボックスに「該当なし」表示と未適用時のヒントを追加する
- [x] 8. 大会名セレクトを開催年の新しい順に並べ替える
- [x] 9. tsc/lint/本番build/E2E/ブラウザ実操作（デスクトップ・モバイル）で検証する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/lib/results-data.ts`: `normalizeEventName` / `formatTimeDisplay` を追加し `loadYearResults` で正規化。`competitionsByRecency` で大会名を年降順ソート。
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx`: URL同期（復元・書き込み・page優先制御）、性別×種目の矛盾自動解除、`withCurrentOption` によるセレクト表示同期、0件時クリアボタン、結果ジャンプリンク、モバイル用グラフ折りたたみトグル、推移チャートのY軸domain＋単年表示、コンボボックスの該当なし/ヒント表示。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css`: 上記UIのスタイル追記（`#results` の scroll-margin 含む）。
- 検証: `tsc --noEmit` / `next lint`（既存warningのみ）/ `next build` 成功。E2Eは filter-selects・mobile-layout 成功。chart-layout はHEADでも失敗する既存問題（優勝タイム推移カードの空状態高さ190pxと他カード260pxの差）で今回のスコープ外。ブラウザ実操作で1〜8全件の挙動を確認済み。
- 備考: `html { scroll-behavior: smooth }` はテスト環境でスクロールが無効化されるため採用せず、既定のハッシュジャンプとした。

## SEO・グロースレビュー優先度高4項目の実装 (2026-07-17)

### Plan
- [x] 1. メインページ(`/`)をServer Component化し、searchParamsから初期データ（結果・統計・フィルタ候補）をSSRする
- [x] 2. `generateMetadata` でフィルタ条件に応じた動的title/description/OGP/canonicalを生成する
- [x] 3. ロングテールSSGページ `/results`（年度ハブ）・`/results/[year]`・`/results/[year]/[competition]` を新設する（パンくず・BreadcrumbList/ItemList/SportsEvent JSON-LD・内部リンク付き）
- [x] 4. sitemap.xml を動的化し、/results 配下の全ページを登録する
- [x] 5. OG画像（/og）を `?title=&subtitle=` 対応の動的カード生成にする
- [x] 6. siteUrl解決を `lib/site-url.ts` に共通化し、layout/robots/sitemap/og/各ページで共用する
- [x] 7. ヘッダー・フッターに「大会結果一覧」リンクを追加、h1をtitleと差別化
- [x] 8. tsc/lint/build/E2E/ブラウザ実操作（dev・本番startの両方）で検証する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/page.tsx`: Server Component化。`getFilteredResults`/`buildFiltersResponse`/`buildStats` で初期表示分をSSRし、UIは `app/search-page.tsx`（client）へ移動してprops受け渡し。JSON-LD（WebSite/Dataset）もサーバー側で出力。
- canonical設計: **Next 14はルートパス+クエリのcanonical（`/?year=...`等）をオリジンのみに丸めるバグがある**（絶対URL・URLオブジェクトでも同様、非ルートパス+クエリは正常）。このため、フィルタが静的ページへ対応付く場合のみcanonicalを出す方針にした（年のみ→`/results/{year}`、年+大会→`/results/{year}/{大会名}`、その他の組み合わせ→canonical省略、`?q=`→noindex）。layoutの一律 `canonical: "/"` は撤去（/rowing-results・/supportは各自定義済み）。
- `/results` 配下: 年度ハブ＋年度ページ（種目別優勝クルー表）＋大会ページ（種目別Final A全結果表）。ビルドで74ページSSG（2026年含む17年度×大会、index.json由来で新年度は自動追随）。`[competition]` は多バイトparamsとdevの `dynamicParams:false` 照合の相性問題があるため `dynamicParams:true` + `notFound()` 判定とした。
- `app/search-page.tsx`: ページリセット判定を「初回スキップref」から「baseQueryスナップショット比較」に変更（StrictModeのエフェクト二重実行で `?page=N` 復元が消えるバグを修正）。URL復元はサーバー側initial propsに一本化し、クライアントの復元エフェクトを撤去。
- 検証: `tsc --noEmit` / `next lint`（既存warningのみ）/ `next build` 成功。E2E filter-selects・mobile-layout 成功（chart-layoutは既存問題で対象外）。dev/本番startの両方で、`/?event=男子エイト&page=2` の完全復元、性別切替時のURL同期・ページリセット、/results各ページの表示・canonical・JSON-LD・404、動的OG画像(200/png)、sitemap.xml 78 URLをブラウザ・curlで確認。

## SEO・グロースレビュー優先度中4項目の実装 (2026-07-17)

### Plan
- [x] 1. 元データJSON（frontend/data/results/*.json）の種目名表記ゆれをバッチ名寄せする（scripts/normalize_event_names.mjs、冪等）
- [x] 2. JARAアップデータ（scripts/jara/update_results.rb）のnormalize_eventにも同一の名寄せ規則を追加し、将来データの揺れ再発を防ぐ
- [x] 3. 技術スタックアイコンをcdn.jsdelivr.netから public/icons/tech/ へ自前ホスト化する
- [x] 4. /rowing-results に「大会結果アーカイブ」内部リンク（/results・最新年度・最新大会）とFAQ 4問＋FAQPage JSON-LDを追加、収録期間表記をデータ由来に動的化
- [x] 5. tsc/lint/build/E2E/ブラウザで検証する

### Review
- `scripts/normalize_event_names.mjs`: 17ファイル769行の event_name を名寄せ（舵手付き/舵手付→舵手つき、クオドルプル→クォドルプル）。event_name以外のフィールド・行数が不変であることをgit HEAD比較で検証済み。2回実行で差分ゼロ（冪等）。
- `scripts/jara/update_results.rb`: normalize_event に同一のgsub規則を追加（ruby -c 構文OK、gsubロジックは単体検証済み）。**Dockerデーモン未起動のためCI相当のupdater testはローカル未実行** — 次回CI（update-jara-results.yml）で実行される。
- `frontend/public/icons/tech/`: devicon SVG 6点（計約12KB）を自前ホスト化し、`app/rowing-results/page.tsx` の参照を差し替え。jsdelivrへの参照はゼロになったことをSSR HTMLで確認。
- `frontend/app/rowing-results/page.tsx`: async化して「大会結果アーカイブ」セクション（/results・最新年度・最新年度の各大会への内部リンク、データ由来で新年度に自動追随）と「よくある質問」4問＋FAQPage JSON-LDを追加。「収録データ 2009年から2025年」の古い固定文言を getDatasetSummary 由来（現在2009〜2026年）へ動的化。
- `frontend/app/globals.css`: `.lp-archive-*` / `.lp-faq-*` スタイル追加。
- 検証: `tsc --noEmit` / `next lint`（既存warningのみ）/ `next build`（90ページ、/rowing-resultsは静的のまま）成功。E2E filter-selects・mobile-layout 成功。ブラウザでアイコン6点のロード成功（naturalWidth>0）・FAQ 4件・アーカイブリンク3件・FAQPage JSON-LDをDOM検証（Browser paneのスクロール後スクリーンショットが空になる環境不具合があり、視覚確認はcomputed styleで代替）。

## フォント改善（next/fontによるWebフォント配信） (2026-07-17)

### Plan
- [x] 1. `next/font/google` で Inter + Noto Sans JP（ともに可変フォント）を自己ホスト配信する
- [x] 2. `globals.css` の font-family を `var(--font-inter), var(--font-noto-sans-jp), ...` に変更する（2箇所）
- [x] 3. tsc / build / E2E / ブラウザで検証する

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/layout.tsx`: Inter（subsets: latin）と Noto_Sans_JP（preload: false）を `variable` 指定で読み込み、`<html>` にクラス付与。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css`: font-family を Inter → Noto Sans JP → ヒラギノ → BIZ UDPGothic の順に変更。数字・欧文はInter、和文はNoto Sans JPで全OS統一表示になる。
- 検証: document.fonts で両フォントの読み込みを確認、テーブルのタイム表示がInterで描画されることを目視確認。`tsc --noEmit` / `next build` / E2E(filter-selects, mobile-layout) 成功。

## UIデザイン改善（toC向けビジュアルパス） (2026-07-17)

### Plan
- [x] 1. タイポグラフィ階層の整理（本文400/ラベル500/操作600/見出し・数値700）
- [x] 2. カラー整理: チャートをブランドブルー＋ゴールドの2系統に統一（旧: オレンジ2種＋緑）
- [x] 3. ヒーロー刷新: H1短縮「ローイング大会結果データベース」＋実績チップ（収録レース数・期間・対象大会）＋波モチーフ
- [x] 4. 種目未選択時は優勝タイム推移カードを非表示（空箱が一等地を占有していた）
- [x] 5. チャート磨き込み: 角丸バー・値ラベル・グリッド簡素化・ツールチップ統一・英語サブラベル日本語化
- [x] 6. テーブル: 全順位を丸バッジ化（メダル色維持）・タイム右揃え・ヘッダ強調・行ホバー
- [x] 7. モバイル: 結果ジャンプをプライマリボタン化＆全幅、カードの団体重複を非表示
- [x] 8. tsc / build / E2E / ブラウザ（デスクトップ・モバイル）検証

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/search-page.tsx`: ヒーロー刷新、チャート配色定数化(CHART_BLUE/CHART_GOLD)、LabelList追加、推移カードの条件レンダリング、順位バッジ化、モバイルカードの団体重複排除。
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css`: デザインパス用スタイル追記（タイポ階層オーバーライド、hero-stats/波モチーフ、rank-badge、テーブル磨き込み、モバイル調整）。
- バグ修正: モバイルのグラフ折りたたみ解除時にResizeObserverが発火せず幅0のままチャートが描画されない問題を、chartsExpanded/eventを幅計測エフェクトの依存に追加して解消。
- 検証: tsc / next build / E2E(filter-selects, mobile-layout) 成功。chart-layout は仕様変更（推移カードの条件表示）に伴い書き直しが必要（既存失敗テスト、タスクチップ発行済み）。

## Vercel移行（プロジェクト作成〜Git連携デプロイ） (2026-07-19)

### Plan
- [x] 1. Vercelプロジェクト `rowing-api` を作成しfrontendをリンク（Hobbyプラン、CLI認証済みアカウント）
- [x] 2. `frontend/vercel.json` を追加（buildCommand: next build ※Docker用NEXT_DIST_DIRを回避、regions: hnd1）
- [x] 3. プレビューデプロイで動作検証（SSR・APIルート・チャート）
- [x] 4. GitHubリポジトリ連携＋Root Directory=frontend をAPIで設定
- [x] 5. push起点の本番デプロイが成功し https://rowing-api-ashy.vercel.app で公開されることを確認
- [x] 6a. NEXT_PUBLIC_SITE_URL=https://rowing-api-ashy.vercel.app をproductionへ設定・redeploy済み（2026-07-19。独自ドメイン確定時は値を差し替えて再デプロイ）
- [ ] 6b. NEXT_PUBLIC_GA_MEASUREMENT_ID 設定 ※GA ID提供待ち
- [x] 7a. 本番ドメインDNS切替（2026-07-19: NEXT_PUBLIC_SITE_URL=https://rowing-api.com へ差し替え→ドメインをVercelプロジェクトに追加→redeploy→Route53のapex AレコードをVercel（216.198.79.1/64.29.17.1）へUPSERT。SSL(Let's Encrypt)・canonical/OGP・主要ページ・API v1のJSON応答を本番検証済み。ロールバックはAレコードを18.178.211.215へ戻すだけ）
- [x] 7b. 旧環境の廃止（2026-07-19完了）: ci-deploy-prod.yml削除（74ede55）→ EC2/EIP/SGをterraform targeted destroy → self-hostedランナー登録解除 → ECRイメージ・リポジトリ/OIDCプロバイダ/IAMロール一式をterraform destroy。terraform state空・ECR NotFound・OIDC 0件を確認。インフラはVercel（Hobby）+ Route53のみに。

### Review
- 初回デプロイは `npm run build` の `NEXT_DIST_DIR=.next-build` により出力先不一致で失敗 → vercel.json の buildCommand 上書きで解決。
- プレビューURLはDeployment Protection(要Vercelログイン)のためChromeの実セッションで検証。
- 本番URLで検索(364件)・URLフィルタ復元・API v1(JSON)・タイム表記を確認。JARA自動更新のcommit→pushがそのまま自動デプロイに繋がる構成になった。
- 注意: NEXT_PUBLIC_SITE_URL未設定のため、canonical/OGPがlocalhostフォールバックの状態。ドメイン確定後に設定要。
  → 2026-07-19 対応済み。vercel.app本番URLをproduction環境変数に設定しredeploy。canonical/og:url/og:imageが本番URLで出力されることをcurlで確認。

## マーケレビュー優先度高対応（団体ページ・歴代記録・シェア導線・本番URL） (2026-07-19)

### Plan
- [x] 1. NEXT_PUBLIC_SITE_URL をVercel productionへ設定しredeploy・curl検証
- [x] 2. 団体ページ `/organizations` `/organizations/[slug]`（274団体、通算メダル・種目別ベスト・年度別戦績、SportsOrganization JSON-LD）
- [x] 3. 歴代記録ランキング `/records` `/records/[event]`（30種目、歴代最速Top20、ItemList JSON-LD）
- [x] 4. Xシェアボタン（`app/components/share-x-link.tsx`）を大会ページ種目見出し・団体ページ・記録ページに設置
- [x] 5. sitemap.xml へ records/organizations 系URLを追加、ヘッダー/フッターに「歴代記録」「団体別」ナビ追加、大会結果テーブルの団体名を団体ページへ内部リンク化

### Review
- 団体名に `/` を含むケース（CRIMSON/GANG等）があるため `organizationSlug()` で `--` に置換し、復元は一覧との突き合わせ（`findOrganizationBySlug`）で行う。
- 歴代記録はFinal A/B両方を対象（データはFinal A/Bのみ収録、time_seconds不正値0件を確認済み）。
- 検証: next build（org 274 + records 30ページの静的生成を確認）/ next lint（新規エラーなし）/ dev serverで records・organizations・大会ページのシェアボタン・内部リンク・コンソールエラーなしを確認。
- 未対応（優先度中以下）: 個人結果カードOGP、選手ページ、種目単位の大会ページ、RSS等リテンション導線。
  → 優先度中は下記セクションで対応済み（2026-07-19）。

## マーケレビュー優先度中対応（選手ページ・種目単位ページ・RSS） (2026-07-19)

### Plan
- [x] 1. 選手個人ページ `/athletes` `/athletes/[name]`（シングルスカル543名、種目別自己ベスト・出場レース一覧・個人OGPカード・シェアボタン・Person JSON-LD）
- [x] 2. 種目単位の大会ページ `/results/[year]/[competition]/[event]`（653ページ、Final A/B全結果、優勝者入りOGP・シェアボタン）
- [x] 3. RSSフィード `/feed.xml`（大会単位58件・年降順、layoutにalternate+フッターRSSリンク）
- [x] 4. 内部リンク: 大会ページ種目見出し→種目ページ、スカルのクルー名→選手ページ（大会・記録ページ）、sitemapへathletes/種目ページ追加（計約2,200URL）
- [x] 5. ナビに「選手別」追加

### Review
- 個人名が取れるのはシングルスカルのみ。`isAthleteRecord()` で判定し、`crew_name === organization` の欠損4行は除外。選手ページには同姓同名集約・団体種目非収録の注記を明示。
- 「個人結果カードOGP」はX intentに任意画像を添付できないため、選手ページ/種目ページのOGP（自己ベスト・優勝者入り）として実装。シェアURLのカードで同等の効果を出す方式。
- グローバル `table { table-layout: fixed }` が静的ページの多列テーブルにも適用され長い大会名がセルからはみ出すバグを発見 → `.static-table { table-layout: auto }` で上書き修正。
- 検証: next build（静的1,591ページ）/ next lint エラーなし / devで選手・種目ページ・feed.xml（XML valid）・検索ページ無影響・コンソールエラーなしを確認。

## Vercel Web Analytics導入 (2026-07-20)

### Plan
- [x] 1. @vercel/analytics を導入し layout に <Analytics /> を追加（d028021）
- [x] 2. ダッシュボードで有効化（ユーザー操作）→ 反映には再デプロイが必要なため redeploy 実施
- [x] 3. 本番で計測動作を確認

### Review
- 有効化直後は /_vercel/insights/script.js が404 → 仕様上、有効化後の再デプロイで配信開始。
- 本番(rowing-api.com)でスクリプト読込200・ページビュービーコン POST 200 を確認。スクリプトは難読化パス（/e03ad93f…/script.js）で配信される（アドブロッカー回避のVercel仕様）。
- GA4は併存中。日常のアクセス把握はVercel Analytics、North Star KPI(search_execution等のカスタムイベント)はGA4継続。KPI表示の簡素化(Looker Studio 1枚 or Umami/Plausible移行)は今後の選択肢。

## Clubhouseデザイン全面適用（モバイルファースト） (2026-07-20)

### Plan
- [x] Phase 1: デザイントークン再定義（:root変数拡張、旧パレット→新パレットの一括置換、背景グラデ）
- [x] Phase 2: 検索ページ（カード角丸24px・入力2px枠/44px高・ピルボタン・オレンジCTA・チャート #4d94ff/#ffb84d）
- [x] Phase 3: 周辺ページ（/records /organizations /rowing-results 等はトークン波及で追随を確認。LPの旧UIスクショ lp-fv-screenshot.png を新デザインで再生成）
- [x] Phase 4: 状態磨き（フォーカスリング・ホバー・ページネーション active・単年表示の色）
- [x] Phase 5: 検証（tsc / build / E2E 2本成功。モバイル390・デスクトップ1280でスクショ確認）

### Review
- `/Users/tnakamura/git/rowing-api/frontend/app/globals.css`: :rootにClubhouseトークン（--accent, --radius-card等）を新設し、旧色をperlで一括置換。末尾にClubhouseレイヤー（ピル化・角丸・CTA）を追加。カードは枠線なし+ソフトシャドウに統一。
- `/Users/tnakamura/git/rowing-api/frontend/app/search-page.tsx`: チャート配色を #4d94ff / #ffb84d に、ツールチップ・軸ラベルも新トークンへ。
- CTAはオレンジ地 #ff8a3d + 濃色文字 #46240a でコントラスト確保（白文字はAA未達のため不採用）。
- デザイン方向はA/B/C比較（design-concepts/ にPNG保存）からユーザーがCを選択。

## SEO改善（優先度高: title最適化・不要スクリプト排除） (2026-07-20)

### Plan
- [x] 1. 大会別・イベント別結果ページのtitleに「ローイング」を注入（大会名に既に含む場合は二重回避の条件分岐）
- [x] 2. 団体別・選手別・歴代記録ページのtitleに「ボート」を追加（旧称クエリ対策: 「◯◯のローイング・ボート記録」等）
- [x] 3. Figmaキャプチャスクリプト（mcp.figma.com）を開発環境限定に変更（本番のCWV・セキュリティ配慮）
- [x] 4. tsc / build / E2E で検証、devサーバーで各ページのtitleタグを実測確認

### Review
- 変更ファイル: results/[year]/[competition]/page.tsx、同[event]/page.tsx、organizations/[slug]/page.tsx、athletes/[name]/page.tsx、records/[event]/page.tsx、layout.tsx
- 実測: 「第103回全日本ローイング選手権大会（2025年）結果」（二重回避）/「第88回全日本選手権大会（2010年）ローイング結果」（旧称に注入）/「早稲田大学のローイング・ボート記録」
- 背景: 競技名が「ボート」→「ローイング」に改称された経緯があり、旧称系クエリ（団体名+ボート 記録 等）の取りこぼし防止が目的（marketerレビュー起点）
- 優先度中の項目（本文へのボート/漕艇の自然な言及・sitemap lastModified・SportsEvent構造化データ）は未着手

## SEO改善（優先度中） (2026-07-20)

### Plan
- [x] 1. 団体別ページの本文に「ボート・漕艇」を自然に1箇所追加（h1も「ローイング・ボート記録」へ統一）
- [x] 2. sitemap.tsのlastModifiedをデータ由来に（過年度=年末日付、最新年度=現在時刻。団体/選手/種目は最終掲載年から算出）
- [x] 3. robots.tsに Disallow: /api/ を追加（クロール予算節約）
- [x] 4. SportsEvent構造化データ → 調査の結果、既に実装済みと判明（レビュー時の見落とし）。対応不要
- [x] 5. tsc / build / E2E、devでrobots.txt・sitemap.xml・団体ページ本文を実測検証

### Review
- 変更: organizations/[slug]/page.tsx（h1・subtitle）、app/sitemap.ts、app/robots.ts
- sitemap実測: /results/2010系がビルド時刻→2010-12-31(JST)に。トップ等の静的ページはnow維持
- 本文の「ボート・漕艇」は団体ページのsubtitle 1箇所のみ（競艇との語衝突を避け複合語で自然に）

## サブタイトル整理（ヒーロー圧縮） (2026-07-20)

### Plan
- [x] 1. 英語装飾ラベル(hero-kicker)を全ページから削除（CSSの残骸も掃除）
- [x] 2. 検索トップのsubtitle削除（実績チップと重複のため）
- [x] 3. 詳細ページのsubtitleを1文に圧縮（団体=銀銅は直下のメダルカードと重複、種目記録=最速記録はランキング1位と重複、選手=大会名を省略）
- [x] 4. 一覧ページ（organizations/records/athletes/results）は実情報のため現状維持
- [x] 5. tsc / build / E2E、モバイル390pxでファーストビュー改善を確認

### Review
- モバイルのファーストビューが圧縮され、検索トップでは結果ヘッダまで1画面に収まるようになった
- SEOへの影響: キーワードはtitle/description/h1が担っており本文削減の影響は軽微

## GA4計測の復旧（Vercel移行後の停止対応） (2026-07-20)

### Plan
- [x] 1. NEXT_PUBLIC_GA_MEASUREMENT_ID（G-3WVHGY2Z3S）をVercel Production環境変数に設定
- [x] 2. 本番を再デプロイして反映
- [x] 3. 本番検証: gtag読み込み（正しいID）・page_view送信・カスタムイベント（search_execution等）のdataLayer流入を確認
- [x] 4. Looker Studio KPIダッシュボード手順書（docs/kpi-dashboard.md）をコミット

### Review
- Vercel移行（7/19）〜本日までGA4は計測停止していたため、この期間のデータは欠損（復旧不能）
- Vercel Web Analyticsは並行稼働中。日常はVercel、KPI（週次検索実行数）はGA4+Looker Studioの役割分担

## メディア記事によるSEO強化 (2026-07-21起票)

### Plan
- [x] 1. ブログ基盤の実装: `/articles` セクション(一覧+記事ページ、Article構造化データ、sitemap組み込み、OG対応)
- [x] 2. 1本目: 自前データ分析記事のドラフト「データで見る大学ボート勢力図(過去17年)」— 5,400レースのDBから集計、図表付き
- [ ] 3. 2本目以降の候補: 大会ガイド(「全日本ローイング選手権とは」)→入門・用語系→エルゴ系(アフィリエイト布石)の優先順
- [ ] 4. 運用方針: 月2〜4本まで・データの裏付け必須(AI量産はscaled content abuse対策として回避)。ドラフトはClaude、体験・所感はユーザーが加筆

### メモ
- 狙い: DBページだけでは拾えない裾野クエリの受け皿+被リンク獲得+サイト品質シグナル
- 着手タイミングは自由(インデックス処理待ちと並行可)。8/1の定点観測結果と合わせて優先度を再確認

### Review (2026-07-21 1-2完了)
- /articles(一覧)+ /articles/university-power-map-2009-2025 を公開。集計はビルド時に実データから実施(2009-2025固定)
- 発見: 日大累計67個だが2018年以降はペース半減、仙台大2→14個で台頭、年別最多も7個→3-5個で群雄割拠化
- Article JSON-LD・OGP・ナビ/フッター・サイトマップ対応済み。大会名の表記揺れ(大学選手権/大学ローイング選手権)は正規表現で吸収
- 3本目以降は未着手。記事公開のX告知は別途

## 記事カレンダー 2026年度後半 (2026-07-22作成)

運用方針: 記事は完成したら即公開(月2〜4本上限)。ストックするのは記事ではなくネタと集計。公開タイミングは大会日程に従属させ、ガイド記事は大会3〜4週間前に出す。X告知は「公開直後」+「大会直前の再掲」の2回。

### 大会日程(JARA公式 2026年度)
- 第53回全日本大学ローイング選手権(インカレ): 8/26(水)-30(日) 戸田 ※オックスフォード盾レガッタ併催
- 第67回全日本新人ローイング選手権: 10/23(金)-25(日) 戸田
- 第104回全日本選手権: 6/4-7 済み(収録済み)
- 全日本軽量級: 2026年度日程は公式未記載(判明したら追記)

### 公開スケジュール
- [x] 【〜8/5公開】インカレガイド記事「全日本大学ローイング選手権とは|日程・種目・歴代優勝クルー」(2026-07-22公開: /articles/university-championship-guide)
      - 大会3週間前。検索需要の立ち上がりに合わせる。歴代優勝はDBから自動集計、/results・勢力図記事へ内部リンク
      - X告知: 公開時 + 8/25前日に再掲
- [ ] 【9月上旬】インカレ結果データ記事「2026年インカレで勢力図はどう動いたか」
      - 2026年結果のデータ反映後。勢力図記事(university-power-map)の続編として内部リンクで往復
- [ ] 【10月上旬(〜10/2)】新人戦ガイド記事「全日本新人ローイング選手権とは」
      - 大会3週間前。X告知2回の運用同上
- [ ] 【9月中旬〜10月の谷間】エバーグリーン分析「優勝タイムは速くなっているのか|種目別17年推移」
      - 季節非依存。既存の優勝タイム推移データを活用
- [ ] 【11月〜冬】オフシーズン枠: 入門・用語記事(「レガッタとは」等)、エルゴ関連記事
      - 冬はエルゴシーズン(大学の冬トレ・エルゴテスト時期)。アフィリエイト布石はここから

### 各記事の共通フロー
作成 → article-review(校正サブエージェント) → 要修正反映 → 公開 → X告知(humanizer-ja適用)

## Next 16 への更新と OpenNext 回避フラグの撤去 (2026-10-21)

背景: `@opennextjs/cloudflare` 1.20 の build が Next 15.5 を「公開から2年でサポート外」として拒否し、CI の Deploy to Cloudflare が失敗。3d8c729 で `--dangerouslyUseUnsupportedNextVersion` を付けて暫定復旧した。根本対応として Next 16 へ上げる。

### Plan
- [x] 1. `next` 16.4.2 / `eslint-config-next` 16.4.2 / `@opennextjs/cloudflare` 1.20.12 / `wrangler` 4.151 に更新(OpenNext 1.20.12 の peer は `next >=16.4.1`)。react 19.2 は Next 16 の要件(19.2+)を満たすので据え置き
- [x] 2. 破壊的変更の対応: `next lint` 廃止 → ESLint 9 + flat config、`webpack` カスタム設定(dev キャッシュ無効化)は Turbopack 既定化で不要になるので削除、params/searchParams の Promise 化は 15 で対応済みなので確認のみ
- [x] 3. `cf:build` / `cf:preview` / `cf:deploy` からフラグを外し `npm run cf:build` を通す
- [x] 4. `npm run lint` / `npx tsc --noEmit` / `npm test` / `npm run build` を通す
- [x] 5. dev サーバーでホーム・検索・大会・選手・記事・/og を目視確認(見た目は変えない)
- [x] 6. コミット(push は指示待ち)

### Review
- 更新後の版: next 16.4.2 / eslint-config-next 16.4.2 / eslint 9.39 / @opennextjs/cloudflare 1.20.12 / wrangler 4.151.3。react・react-dom は 19.2.0 のまま(Next 16 の要件は 19.2+。OpenNext 1.20.12 は `next >=16.4.1` を要求するので 16.3 以下では解決しない)
- `next lint` 廃止: 公式 codemod `next-lint-to-eslint-cli` で `lint: eslint .` へ。生成された eslint.config.mjs は不要な `path`/`__dirname` を落として整理し、.eslintrc.json / .eslintignore は削除。CI は lint を回していないので workflow の変更は不要
- eslint-config-next 16 に同梱の react-hooks 7 で新ルール `set-state-in-effect` が app/search-page.tsx のページ番号→入力欄の同期 effect をエラーにした。React 公式の「レンダー中に前回値と比較して setState」パターンへ置き換え(挙動は同じ)。`.next-dev-preview2/` の古いビルド産物も lint 対象に入っていたので globalIgnores で除外
- `next.config.mjs` の `webpack` カスタム(dev のキャッシュ無効化、ca6ee22)は Turbopack 既定化で `next build` が拒否するため削除。Turbopack はこのキャッシュ設定を持たない
- Turbopack(lightningcss)が globals.css の記事セクション冒頭コメント(`.article-card*/` と書いていた箇所)を途中でコメント終端と解釈して dev が 500 になった。コメントの表記を変えて解消。`next build` は通っていたので dev のみの事象
- Next 16 が tsconfig.json(`jsx: react-jsx`、`<distDir>/dev/types` の include)と next-env.d.ts(`import` 形式、root-params.d.ts)を書き換える。distDir が 3 つ(.next / .next-dev / .next-build)あるので dev/types の include は 3 つとも先に入れ、以後の churn を防いだ
- 検証: `npm run build` / `npm run cf:build`(フラグなし)/ `npm run lint` / `npx tsc --noEmit` / `npm test` すべて成功。dev サーバー(5174)でホーム・/search?year=2025・大会・選手・記事・/og?title=test を本番とスクリーンショット比較して差分なし。さらに `wrangler dev` で .open-next/worker.js を起動し、同じ 8 ルートが Workers ランタイムで 200 を返すことを確認(/og は image/png)
- 見送り: ESLint 10(eslint-config-next 16.4 は対応しているが、今回は codemod が入れた 9 系に留めた)、React 19.3 / @types/react 19.3(必須ではない)、React Compiler・cacheComponents(未採用のまま)
- push と本番デプロイは指示待ち

## 記事レビューに読者体験の段階と品質ループを追加(2026-10-22)

- [x] `.claude/agents/article-reader-reviewer.md` を新設。記事の種類ごとの既定読者(大会ガイド/結果記事/分析/用語集・入門)と「開く場面」を決め、最初の一画面・情報の順番・見出し・導線・前提知識を見る。指摘に高/中/低を付け、高・中が無ければ「合格」。2回目以降は前回の指摘を1件ずつ判定し、新しい「低」は出さない
- [x] `article-review` スキルを 1 読者体験 → 2 yomiyasu → 3 校正 の3段階にし、1 と 3 は判定が合格になるまで「修正 → 再レビュー」を繰り返す(上限3回、見送りは方針違反と事実の消失だけ)。article-proofreader にも「判定」行を追加
- [x] 動作確認: 新人ガイドで1回目を回し、要改善(高1・中5・低2)の報告が定義どおりの形式で返ることを確認。記事への反映は別途

### Review
- 読者体験は構成を動かすので、文章を整える yomiyasu の前に置いた。校正の「構成・読みやすさ」と重なる部分は、順番・導線・表の取捨選択を 1、リード・見出しの論理・用語補足・まとめを 3 に振り分けた
- ループが終わらないのを防ぐため、レビュー側に「2回目以降は基準を動かさない」、メイン側に「上限3回」と「見送ってよい条件」を固定した

## 新人ガイド記事に article-review のループを適用(2026-10-22)

- [x] 読者体験(article-reader-reviewer): 1回目 要改善(高1・中5・低2)→ 2回目 要改善(修正で生じた中1・低2)→ 3回目 合格。構成を「どんな大会か → 大会期間中の結果の見方 → 日程と会場 → 出場できる人 → 種目構成 → 2025年の優勝クルー → 男子エイトの歴代 → 最速タイム → (年別の結果記事) → 記録を検索する → 注記」に組み替え、JARA の結果・競漕日程・エントリー表へのリンク、3日間の流れ(競漕日程 10/22 時点)、出場資格の箇条書き、用語集・インカレガイドへの導線を追加。結果記事が0件のときは h2 を出さない。最速タイムの表は「タイム(年)」の3列に
- [x] yomiyasu: 新しい地の文の静的検査(93→98点)。4箇所(予定の文末、長文の分割、エルゴ補足の独立、「年のリンクから」)
- [x] 校正(article-proofreader): 1回目 要改善(手書き事実5件: 「例年10月下旬」→「10月から11月にかけて」(2017〜2025の期日を JARA で確認)、24日の Final 範囲 C〜L、出場資格の前提と混成の扱い、インカレとの違いの言い方、臨時駐車場は出場団体向け。推奨7件も実装: 毎年n種目を全年で判定、2026年データ投入後に自動で文言が切り替わる `awaitingResults`、updatedAt)→ 2回目 合格。注意2件(要項にない括弧書きの削除、更新日の表示を formatDate に)も反映
- [x] スマホ幅で積み表示のセル(クルー名+団体リンク、タイム+年リンク)が flex で散らばっていたので `<span>` で包んだ

### Review
- ループは 読者体験3回・校正2回 で収束した。2回目以降に「新しい低は出さない」「前回の指摘を1件ずつ判定」を定義しておいたので、基準が動かず終われた
- 手書きの事実は一次情報の URL と確認日を本文に残す。校正側がそのまま突き合わせられる

## 下書き記事 first-regatta(はじめてのボート大会)を仕上げて公開(2026-10-22)

- [x] 未コミットの下書き(2026-08 作成、どのブランチにも無かった)を静的エクスポート後の OG 方式(`ARTICLE_OG` + `ogImages(articleOg(meta))`)へ移行。旧 `public/og-thumb/first-regatta.png` は削除。publishedAt を公開日 2026-10-22 に
- [x] 手書きの数字(Final B 2,785件 → 実データ 2,841件で古くなっていた、男子エイトの中央値の幅、最速との差、収録大会数)をすべてビルド時集計に置き換え
- [x] 読者体験(article-reader-reviewer): 1回目 要改善(高3・中4・低1: 大会ガイドへの導線なし、結果の見方が末尾FAQに埋もれる、家族・友人の入口なし ほか)→ 2回目 要改善(修正で生じた中1)→ 3回目 合格。h2 を エントリー → 当日の流れ → 予選から決勝 → 結果はどこで見られるか → タイムの見方 に。FAQ は本文に統合。表は女子2種目を足して5種目、列名は「中央値」
- [x] yomiyasu: 静的検査は文末の連続のみ。本文は変えず
- [x] 校正(article-proofreader): 1回目 要改善(「決勝はA・Bに分かれます」が新人ガイドの Final C〜 と矛盾 → 段数は大会で違うと明記。推奨: 歴代最速/全期間の最速の明記、太字+コロン → 太字+句点、推量と表記の統一、記事末の次に読むもの)→ 2回目 合格
- [x] dev サーバーでスマホ幅・PC 幅の表示を確認(積み表示の5行表、ページ内アンカー)。lint・tsc・build 通過

### Review
- 下書きの手書き数字は2か月で実データとずれていた(Final B 件数)。記事の数字は最初から式で出す方針を徹底する
- 入門記事でも「読者がどこへ飛ぶか」(要項・速報・結果)が高の指摘になった。導線は記事の種類に関係なく最初に見る

## 新人ガイドを「大会説明は薄く、データ分析を厚く」に作り直し(2026-10-22)

- [x] 大会説明を「大会の概要」1節(速報・日程・大会ページ → 名称・種目・資格)に圧縮。日程と会場・出場できる人の節は廃止
- [x] データの節を7つに: 2025年の優勝クルーと2位との差(GapBars、連覇表示)/ 男子エイトの歴代(3列+年別結果ページへのリンク)/ 優勝回数の多い団体(棒グラフ上位10、何種目で勝ったか)/ 種目別の優勝団体数・最多優勝・最長の連続優勝 / 大学以外の優勝(所属別件数、大学が独占した年、26件の一覧、高校8校・社会人など7団体)/ 接戦だった決勝(平均差、1秒未満の件数、上位8)/ 種目別の優勝タイムの幅。すべてビルド時集計
- [x] 読者体験: 1回目 要改善(中6・低2: 速報が遠い、種目一覧の重複、Final A の補足、年ごとの歴代、節の順、年×所属表が長い)→ 2回目 合格
- [x] yomiyasu: 静的検査のみ(文末の連続と意味を担う「ではなく」)
- [x] 校正: 1回目 要改善(全集計は再集計と一致。要修正は「32にのぼります」の単位抜け。推奨: 資格要約の「一般団体」「中学卒業」、「唯一の大型艇」、ヒタ市・関西電力の事業所別の注記、GapBars との重複、コロン)→ 2回目 合格。ビルドはバックグラウンドで実行中のまま使用上限に達したため、結果は次のセッションで確認する

## 検証・push とリダイレクト Worker の Route 化(2026-10-22)

- [x] 前セッションで未確認だった新人ガイド作り直し(7c89f66)の検証: `npm run lint`(エラー0・既存の `<img>` 警告1)/ `npx tsc --noEmit`(0)/ `npm test`(19件)/ `npm run build`(OG 1,971枚)すべて成功。出力HTMLの h2 がデータ中心の構成に入れ替わっていることも確認
- [x] 7c89f66 を push。Deploy to Cloudflare 成功(2分9秒)、本番の記事2本が200
- [x] 未コミットだった2件を分けてコミットし push: 2684f22(tsconfig に `.next-dev-preview/dev/types` を追加)、559388a(リダイレクト Worker を `custom_domain` から Workers Route へ)
- [x] f798cb3: `.gitignore` に `infra/ec2/` の state・backup・tfvars・`.terraform/` を追加(`infra/github/` しか塞いでいなかった)。`git check-ignore` で4つとも確認
- [x] `workers/rowing-api-redirect` で `wrangler deploy`。トリガーは `rowing-api.com/*` (zone name: rowing-api.com)、Version ID 823db74d-544e-4d44-8d04-06e039f886e4

### Review
- `deploy-cloudflare.yml` の paths は `frontend/**` と workflow 自身だけなので、`.gitignore` や `workers/` の変更では CI は動かない。Worker は手で `wrangler deploy` する必要がある
- wrangler の OAuth は保存済み認証(8/4)が失効していて、Bash からは非対話で弾かれた。ターミナルタブで実行して認可。認可コードの待ち受けは2分程度で閉じるので、ブラウザでの承認はその場で済ませる
- デプロイ前後で同じ5URLを突き合わせ、301の挙動とパス・クエリの引き継ぎに差分がないことを確認した。`www.rowing-api.com` は前後とも名前解決せず(000)。Route のパターンに www は含まれないので、拾うなら DNS と Route の追加が要る
- 未着手: `infra/ec2/` は `.tf` が1つもなく state と lock だけが残っている。削除するか管理下に戻すかは保留

## 公開リポジトリの履歴から .wrangler/ を除去(2026-10-22)

- [x] `workers/rowing-api-redirect/.wrangler/cache/cf.json`(接続元の所在地・ISP・TLS 指紋)が旧 bf93158(書き換え後は 72eb17f)から公開リポジトリに入っていたため、`git filter-repo --invert-paths --path workers/rowing-api-redirect/.wrangler/` で全履歴から除去し、`refs/heads/*` を force push(main 旧 438a977 → 3f4780e、automation/jara-results-2026 も書き換え)
- [x] GitHub から取り直したクローンで、blob・`.wrangler/` に触れるコミット・中身の文字列がいずれも0件であることを確認。手元の main は `fetch` + `reset --hard origin/main` で同期
- [x] このファイル内のコミット参照(25種35か所)を filter-repo の commit-map で新しい SHA に置き換え。件名が新旧で一致することを1件ずつ確認

### Review
- `refs/pull/1/head`(マージ済み PR #1)は GitHub 管理で書き換えられず、旧 SHA を直接指定すると今も読める。完全な削除は GitHub Support への purge 依頼が必要(ユーザーが実施)
- force push では deploy-cloudflare.yml の paths フィルタが効かず全量デプロイが走った(内容は同一で成功)
- 書き換え前のバックアップは `~/rowing-api-backup.git`。GitHub Support の対応後に削除する

## 新人選手権2026の結果記事を公開(2026-10-25)

スケジュールタスク `freshman-2026-results-article` の無人実行(20時台の回)。7種目の Final A(各6クルー)が取り込み済みだったので記事を作成。

- [x] `frontend/app/articles/freshman-championship-2026-results/page.tsx` を新規作成。構成: リード(男子エイト日本大学・女子舵手つきクォドルプル同志社大学、日大は男子3種目)→ 7種目の優勝クルーとタイム(2位と差、前年の優勝、連覇表示、全着順への導線、男女別の団体別優勝数と「1大会で男子3種目は収録範囲で初めて」、収録範囲で最速の優勝タイム)→ 男子エイト Final A 全着順 → 女子舵手つきクォドルプル Final A 全着順 → シングルスカルの優勝者 → 高校・混成・社会人などのクルー(Final A 12クルー、全種目大学優勝は2018年以来)→ 全種目の結果への導線 → 注記。数字はすべて `allResults()` からビルド時集計
- [x] `frontend/lib/articles.ts` にエントリ、`frontend/lib/og-targets.ts` の `ARTICLE_OG` に title/subtitle を追加
- [x] 読者体験: 1回目 要改善(高1: 全着順への導線が末尾だけ / 中4: 着順表が2種目だけの説明、団体別の表2枚が重複、Final A の補足、「2位との差」列の中身)→ 全件対応(団体別の表2枚は削り、男女別の団体数と「初めて」の事実は第1節の段落へ移した)→ 2回目 合格(残った低: 結果ページへのリンクが冒頭と末尾で重複。末尾は解説記事・JARAへの出口も兼ねるので残した)
- [x] yomiyasu: 「優勝を団体別に見ると〜分けて数えて、」の文の組み直し、体言止め2か所を述語まで、結果ページの2文を1文に、「全種目を勝った」→「制した」。書き手に確かめたい点はなし(「参考程度に見てください」は意図した注意書きとして残した)
- [x] 校正: 1回目 合格(要修正0、本文の数値はすべて再集計と一致)。推奨のうち「勝っています」→「勝ちました」、「艇がいちばん大きい」→「乗員がいちばん多い」、大学以外の2位3クルーの文の組み直し、import のインデントを反映。末尾の結果ページへの重複リンクは上記の理由で残した
- [x] 検証: `npm run lint`(エラー0・既存の `<img>` 警告1)/ `npx tsc --noEmit` / `npm test`(19件)/ `npm run build`(OG 2,006枚)すべて成功。出力 HTML の数値36項目を `data/results/2026.json` からの再集計と突き合わせて一致、OG 画像 `/og/16a58358e4aa57.png` 生成済み、ガイドが「2026年の種目別優勝クルー」になり結果記事へリンク。375px 幅で横スクロールなし・コンソールエラーなし

### Review
- 校正の推奨を反映した後の再校正は回していない(反映は校正側の文案そのままで、数値・構成は変えていないため)
- 2026年は Final A が各種目6クルー(前年までは4〜5)。前年の優勝との比較はできるが、「2位との差」などは決勝の顔ぶれの数が違う点を注記に書いた
- 所属区分は団体名からの機械判定で、「仙台大学混成」のような大学同士の混成も「混成」に入る

## 結果記事2本を新聞のスポーツ欄調に(2026-10-26)

ユーザー指示で、インカレ2026と新人選手権2026の結果記事を新聞調に揃えた。

- [x] `frontend/lib/race-format.ts`(+テスト4件)を追加: 本文用のタイム「5分58秒13」(`formatRaceTime`)、着差「2秒59」(`formatMargin`、浮動小数は1/100で丸める)、略称「日本大学→日本大」(`shortOrgName`)
- [x] 2本とも常体・結論先行のリードに書き換え。リードで名前を出した大学だけ2回目以降を略称に(`nameOf`)。見出し・表・`OrgLink` は正式名。表のタイムは「5:58.13」のまま
- [x] インカレ記事の本文で手書きだったタイム・差・連覇数(仙台大の3連覇・4位、立命館大の9連覇)をビルド時集計にした。日本大の「2019〜2021年以来」の一文は手書きのまま残した(ユーザーが残した文。校正でデータと照合済み)
- [x] `articles.ts` の description を常体に、`updatedAt` を 2026-10-26 に
- [x] `.claude/skills/article-review/SKILL.md` の「記事の方針」に「年別の結果記事は新聞調」を追加(書式関数、略称、見出しのルール)
- [x] 読者体験: 新人 1回目 要改善(中3・低5: 表の言い直し、全着順の導線の重複、区分列、豆知識)→ 2回目 合格。インカレ 1回目 要改善(中6・低2: 「4連覇を止めた」と「3連覇中」の食い違い、言い直し、導線の位置、略称の混在)→ 2回目 要改善(「連覇を3で止めた」が不自然)→ 3回目 合格。見送り: 男子エイト節の冒頭に「早稲田大は2025年に続いて優勝した」を足す案(見出しとリードの言い直しになるため)
- [x] yomiyasu: 静的検査は2本とも指摘なし。「Final Aは各種目6クルーで争った。女子エイトは行われなかった。」の分割のみ。humanizer-ja のパターンにも該当なし
- [x] 校正: 新人 1回目 合格(推奨3件は現状維持で可とされたもの)。インカレ 1回目 要修正(「このうち」の指示先、地の文の略称漏れ)→ 2回目 合格
- [x] 検証: lint(エラー0・既存警告1)/ tsc / test 23件 / build(OG 2,006枚)。本文の主要な数値をデータから数え直して一致、OG 画像あり、句読点まわりの余計な空白なし

### Review
- 削った文: 新人のシングルスカルの節(選手リンクは表のセルへ)、タイムの但し書き、団体数の言い直し、2位3クルーの列挙、区分列。インカレの「1秒未満の決着は2つ」、金メダル数の表の言い直し、シングルスカル女子の2位との差
- push は未実施(指示待ち)

## 結果記事の作成をクラウドの routine で動かす(2026-10-26)

10/25 の新人選手権では、Mac がスリープしていてローカルのスケジュールタスクが4時間半遅れた。次の大会からは、Mac に頼らずクラウドで記事を作る。対象は収録している4大会すべて、起動は結果の取り込み、公開は main へ push まで自動、モデルは Opus 5.5(いずれもユーザーの選択)。

- [x] 記事レビューが使う `humanizer-ja`(手元で編集した版)と `yomiyasu` 1.1.2 を `.claude/skills/` に入れた(どちらも MIT、LICENSE 同梱)。`article-review` と校正エージェントの `~/.claude` 参照をリポジトリ内のパスに直した
- [x] 手順書 `.claude/skills/results-article/SKILL.md` を新設: 対象の大会と slug(大学・新人・社会人 `shakaijin-championship`・全日本 `japan-championship`)、実行の判定(schedule.json の最終日〜2日後)、そろったかの判定(今年の Final A 種目を JARA で確認。種目は年で入れ替わる)、ロック、記事の構成、検証、公開と失敗時の扱い
- [x] `in_race_window.py` が `frontend/data/schedule.json` も読むようにした(各大会の初日〜最終日の翌日)。race-windows.json への追記漏れで取り込みが1日1回になる問題の根本対応。`--finals` で最終日〜2日後だけを判定
- [x] routine「rowing-api: 大会の結果記事を作って公開」(`trig_01LWyBVwgxu83kkJ3nmsMoyM`、Opus 5.5、コネクタなし、年1回の予備の時刻のみ)を作成。routine を起動できる GitHub イベントは PR・リリース・Issue だけで push は不可だったため、API トリガーにした。`update-jara-results.yml` が大会の最終日〜2日後の直接コミットのあとに `.github/scripts/fire_results_routine.sh` で呼ぶ(Secret `CLAUDE_ROUTINE_TOKEN`、失敗しても警告のみ)。手動の再実行は Actions の「Fire results-article routine」
- [x] ユーザー側の設定: Claude GitHub App を rowing-api にインストール、環境「Default」を Custom にして `www.jara.or.jp` と `regattanavi.jp` を許可、API トークンの発行と Secret 登録、不要な GitHub イベントの削除

### Review
- 試験用 routine(`trig_01PkMfHqU7pj7ZL9H8zHUzAm`、1回限り)を2回動かした。1回目は push と外部接続が 403。設定後の2回目は、ビルド(OG 2,006枚)・JARA と本番への接続・ブランチの push・main への dry-run が通り、ブランチの削除だけが 403。`gh` はトークンが無効のまま
- ブランチを消せないので、ロックは消さずに `lock:` / `unlock:` の空コミットを積み足す方式にした。push できない変更や拒否された公開は、日時付きの新しいブランチに残す
- 手動ワークフローから本番 routine を API 経由で起動し、新人選手権の記事が公開済みと判定して14秒で終わることを確かめた。main への実際の push は、次の大会の本番で初めて通る(dry-run のみ確認済み)
- 次の大会は 2027年5月の社会人選手権の見込み。`frontend/data/schedule.json` に2027年の日程を転記しないと、取り込みも routine も動かない
- `race-windows.json` の第104回全日本選手権(9/10〜15)は誤りだった。JARA の大会ページの期日は 2026年6月4日〜7日で、台風の告知も6/4・5の日程変更だけ。結果は7/17の取り込みで162行入り、以後変わっていない。2026-10-29 に消した(schedule.json と重複していた大学・新人の2件も消して、race-windows.json は上書き専用の空にした。2026年の全日の判定が変わったのは 9/10〜15 だけ)

## 旧種目名(◯子舵手なし◯◯)の結果ページをリダイレクト(2026-10-29)

- [x] 2026-10-29 のアクセス分析で、Search Console の 404 が92件(9/04 の61件から増)、うち87件が `/results/<年>/<大会>/<◯子舵手なし◯◯>` と分かった。7/23 の名寄せ(d969d02)で `/records/` の7件だけにリダイレクトを付け、結果ページは漏れていた(9/15 の観測で見つけたまま未対応だった)
- [x] 名寄せ直前のデータ(d969d02 の1つ前)から、2009-2020 年の旧 URL 159件(年・大会・旧種目)を作り、`frontend/public/_redirects` に今の種目名への 301 を足した(f9f3c0b)。旧種目名は増えないので固定の一覧
- [x] 検証: 行き先159件がすべてビルドに実在し、旧 URL のページは1つも残っていない。Search Console で見えていた404のうち確かめた16件はすべて一覧に入っていた。デプロイ後、本番で159件すべてが 301 → 行き先 200。既存の `/rowing-results`・`/support`・`/records/` の旧 URL も変わらず 301

### Review
- `wrangler deploy --dry-run` は `_redirects` を検査しないので、Cloudflare 上での振る舞いは本番の curl で確かめた(このMacでは wrangler dev が動かない)
- 404 の残り5件は `/records/PR1 男子シングルスカル`・`/records/PR3 男子ペア`・`/records/JO女子エイト`、`/_next/static/media/…woff2`、`/$`。今回は対象外

## 大会結果一覧(/results)を年×大会の表に(2026-10-31)

- [x] 年ごとに大会名をフルで縦に並べていたのを、行=年・列=大会(全日本・大学(インカレ)・新人・社会人・軽量級)の表にした。セルは回次(第104回)で、大会ページへのリンク。年の列は年別ページと件数。列は `COMPETITION_CATEGORY_RULES` で振り分け、どの列にも入らない大会は表の下の「その他の大会」に出す(今はなし)
- [x] 併催の大会名(「／」「兼」)は該当部分から回次を取る。2021年の「第99回全日本選手権大会 兼 第48回全日本大学選手権」は両方の列に出して「併催」と添える
- [x] モバイル(≤640)は年ごとの積み。共通の積みの枠は使わず罫線だけにし、開催のない大会の行は出さない。リンクは高さ40px
- [x] 検証: lint(既存の警告1件のみ)・build。書き出した `out/results.html` の大会リンク70件がすべて実在。desktop 1280px と mobile 375px で表示を確認(§9 1〜12 を点検、2「箱」を mobile で直した)。PC の高さは 1,320px(前は 3,970px)

## トップページをデータ中心に組み替え(2026-10-31)

- [x] 記事3本(24px見出し+説明+小さな図)が最初の画面を占め、データへの入口が「記録を検索する」ボタン1つだった。10/29 の分析では `/search` が最多ページで、押される率が高いのは選手名の検索。記事への流入は記事ページに直接入るので、トップの扱いを小さくしても影響は小さい
- [x] 見出しの直下に検索窓(選手名・団体名・大会名、`/search?q=` へ送る GET フォーム。JS なしでも動く)。その下にデータの入口4つ(大会結果・歴代記録・団体別・選手別と件数)。記事は「最近収録した大会 / 新しい記事 / はじめての人へ」の3列の一覧で題名と日付だけ。「収録データについて」はボタンをやめて件数の行のテキストリンクに
- [x] 検索の `q` を、空白を除いて照合し、空白で区切った語をすべて含むものに絞るようにした。選手名は「石塚 慎之助」と姓名の間に空白があり、「石塚慎之助」で0件だった。テストを追加
- [x] トップでしか使っていなかった図(`components/home/home-figures.tsx`)と集計(`lib/univ-championship.ts`)を消した。`docs/design-rules.md` §9 のホームの骨格の記述も更新
- [x] 検証: lint(既存の警告1件)・tsc・vitest 26件・build。書き出した静的サイト(`frontend-out`)で、トップの検索窓から「石塚慎之助」を送ると `/search?q=石塚慎之助` で8件(本番は0件)。トップのリンク16件がすべて200。desktop 1280px は1画面に収まり(高さ969px、前は1,174px)、mobile 375px で検索窓とデータの入口が最初の画面に入る(前はボタン1つ)。§9 1〜12 を点検し、mobile の placeholder の切れと「収録データについて」の折り返しを直した

- [x] 「はじめての人へ」はサイトを初めて訪れた人向けなので、「レガッタナビとは」(/about)だけにした(用語集・インカレのガイドは外し、新しい記事の4本に入らないときは記事の一覧から)

- [x] 2026-11-04: トップの検索窓を外し、データの入口4つを見出しの直下に置いた(ユーザーの判断)。検索窓の根拠にした「`/search` が最多」は絞り込みの利用で、フリーワードの需要は確かめていなかった。スマホでは上部メニューが閉じているので、入口の下に記録検索への1行リンクを残し、「次の大会」の帯はその下に移した。`q` の照合の修正と構造化データの SearchAction はそのまま
- [x] 検証: lint(既存の警告1件)・vitest 26件・build。書き出したトップにフォームがなく、リンク14件がすべて実在。desktop 1280px と mobile 375px を確認(リンクの高さ40px、横はみ出しなし)。一時的に大会を足して「次の大会」の帯の位置を確認し、データは戻した。§9 1〜12 を点検、該当なし

### Review
- dev サーバー(`next dev`)では `/search` が0件のままになる(本番ビルドでは正常)。検索の確認は `frontend-out` で行う

# 入門記事「ローイング(ボート競技)とは」 (2026-11-07)

### 背景
- Search Console(08/05〜11/04): 大会名を含まない「ローイング」クエリで表示があるのは「ローイング 用語」だけ(順位3.9・CTR28%)。「ローイングとは」「ボート競技 種目」「ローイング 大会」など年中ある入門需要は受け皿がなく表示ゼロ。用語集が入門需要に強いので同じ型で競技そのものを説明する記事を足す
- 既存の `rowing-glossary`(入部直後の用語)、`first-regatta`(初レース)の手前に置く入口。読者は競技を知らない人(家族・観戦者・入部検討・ローイングマシンと混同している人)

### Spec / Plan
- [x] 1. `lib/articles.ts` に `what-is-rowing` を登録(publishedAt 2026-11-07)、`lib/og-targets.ts` の `ARTICLE_OG` に短い見出し
- [x] 2. `app/articles/what-is-rowing/page.tsx`: リード / 呼び方(協会の改称 1920→1998→2023、大会名に「ローイング」が入った年は収録データから) / 種目の表(艇種8つ) / 距離と進み方(JARA「ローイング競技について」: 全日本級2000m・国スポ等1000m)+種目別最速の表 / 1年の大会(`data/schedule.json` を表に) / 出場団体の内訳(団体一覧と同じ判定) / 結果の見方 / よくある質問 / 注記。数字はすべてビルド時集計
- [x] 3. `rowing-glossary` のリード末尾に新記事へのリンク1文
- [x] 4. article-review(reader-reviewer → yomiyasu → proofreader)
- [x] 5. lint / tsc / vitest / build、OG が1枚増えること、dev で 1280 / 375 確認、コミット。push はユーザー指示待ち

### 判断
- 「艇の説明を書かない」ルールは大会記事向け。この記事は艇種の説明が目的なので表1つと定義文だけにし、散文で言い直さない
- ホームの「はじめての人へ」は /about 専用(2026-10-31)なので触らない。新記事は「新しい記事」欄に自動で載る
- 外部事実は JARA の `about.html`(距離)と `history.html`(1920創立・1998改称)、国立国会図書館典拠(2023年1月改称)で裏取り

### Review
- `/articles/what-is-rowing` を新設(slug `what-is-rowing`、公開日 2026-11-07)。構成: リード / 種目(艇種8つの表: 艇の種類(記号)・乗る人・オール) / 距離と進み方(全日本級=収録5選手権の定義、2000m と 1000m の出典は JARA) / 種目別の最速タイム(男子・女子のエイトとシングルスカル、`formatTimeDisplay`) / 日本の主な大会と1年の流れ(`schedule.json` の4大会: 対象・日程・会場・ガイド記事か収録済み大会ページへのリンク) / 出場している団体 / 当サイトで結果・記録を見る / よくある質問3問(エイトの人数・ローイングマシンとの違い・ボート/漕艇との呼び方) / 注記
- article-review: 読者体験 2回(1回目 要改善 8件 → 呼び方の h2 を FAQ へ、最速表を独立 h2 の2列に、結果案内を1か所に、日程表に「対象」列と大会別リンク、団体の件数を外す、種目表を3列に、description を135字に → 2回目 合格)。yomiyasu(lint 95、推敲7か所)。校正 3回(1回目 要修正3: 見出し「目安」→「種目別の最速タイム(2000m)」、裏付けのない「どちらで検索しても」を削除、「結果の見方」→「結果を見るページ」。推奨: 国スポの時期を削除・正式名に、インカレ(オックスフォード盾を併催)、「毎年ほぼ同じ順」削除、「最も早く」を弱める、日付を `formatDate`、全日本級の定義 → 2回目 要修正1: 高校選抜が全日本級と高校の全国大会の両方で食い違い → 全日本級を収録5選手権に限定し高校選抜を別枠に → 3回目 合格、推奨3件も反映)
- 数値の再集計(Python): 2009〜2026年・70大会・6,527件、「ローイング」付き大会名は2023年から、軽量級は2018年まで、最速 男子エイト 5:39.04 / 女子エイト 6:23.33 / 男子シングルスカル 6:57.71 / 女子シングルスカル 7:48.39。すべて本文と一致
- 検証: tsc / lint(既存の img 警告1のみ)/ vitest 26件 / `npm run build`(OG 2,006→2,007枚、`out/articles/what-is-rowing.html` に title・description・canonical・og:image、sitemap に登録、ホームと記事一覧に掲載)。dev 5175 で desktop / mobile 375 を確認(横はみ出しなし、表3つとも335px)。内部リンク14本と JARA 3本が 200(`/records/種目` は dev では 500 になるが `output: export` の dev 固有事象で本番は 200)
- 残件: push(ユーザー指示待ち)。公開後の判定は GSC で「ローイングとは」「ボート競技 種目」「エイト 何人」の表示と CTR を見る。`schedule.json` に軽量級など5区分以外の大会を足す場合は `ENTRY_BY_CATEGORY` に対象の文言を足す

## 全日本ローイング選手権のガイド記事(2026-11-08)

### 背景
- 2026-11-07 の Search Console 分析で、インカレ・新人にはガイド記事(ハブ)があるが全日本選手権には無く、「全日本ローイング選手権」系のクエリが順位14・表示122と弱かった。インカレ・新人と同じ「ガイド+年別の結果記事」の型にそろえる
- 収録データ: 2009〜2026年の18大会(欠けなし)。Final A は年によって12〜19種目(軽量級は2019年と2022年以降、パラは2024年以降)。2021年は全日本大学選手権との合併開催(大会名に「兼」)。2026年の第104回(6月4日〜7日、海の森)は開催済みで収録済み、2027年の日程は未発表

### Spec / Plan
- [x] 1. `lib/articles.ts` に `all-japan-championship-guide` を登録(publishedAt 2026-11-08)、`lib/og-targets.ts` に短い見出し、`data/schedule.json` の全日本選手権の行に `guide` と大会ページ URL
- [x] 2. `app/articles/all-japan-championship-guide/page.tsx`: 新人ガイドを雛形に、日程・会場・出場資格(要項PDF)、結果・競漕日程の見方、種目と出場条件、最新年の種目別優勝と2位差・連覇、優勝回数の多い団体(男女別+大学/社会人の内訳)、男子エイト・女子エイトの歴代、優勝タイムの幅、`all-japan-championship-<YYYY>-results` の自動列挙、検索導線、注記。数字はすべてビルド時集計
- [x] 3. 入門記事 `what-is-rowing` の「出場している団体」から全日本選手権・新人選手権のガイドへリンク(日程表の「大会ガイド」は schedule.json の guide で自動)
- [x] 4. tsc → dev(5175)で desktop / 375px → article-review(reader-reviewer → yomiyasu → proofreader)
- [x] 5. lint / vitest / build(`out/articles/all-japan-championship-guide.html` と OG 画像)、コミット。push はユーザー指示待ち

### 判断
- 大会の絞り込みは `/全日本(ローイング)?選手権/`。2021年の合併開催(「第99回全日本選手権大会 兼 第48回全日本大学選手権」)も含め、注記で「記録検索の大会区分では全日本大学選手権に入る」と断る
- 男女の判定は event_name に「男子」「女子」を含むか(「軽量級男子…」「PR1 男子…」が先頭判定だと落ちるため)
- 日程・会場・大会名は `schedule.json` の全日本選手権の行から取り、次回の行が無い(開催済み)ときはリードに「翌年の日程は未発表、JARA の大会日程に載る」を出す。schedule.json に2027年の行を足せば自動で「開かれます」に切り替わる。`articles.ts` の description は静的なので、年度更新のときに書き換える
- 優勝タイムの幅の節は reader-reviewer が「削るのを推す」としたが、最も遅い優勝タイムと幅はほかのページに無い事実で依頼の仕様にも入っているため残し、解説2文と「収録」列を削って4列にした。本文の最大/最小は18大会すべてで行われている12種目に限る
- 大学/社会人の内訳は `isStudentOrganization`(検索の「学生/社会人」と同じ判定)で振り分け、注記で機械的な区分と断る

### Review
- `/articles/all-japan-championship-guide` を新設。収録18大会・優勝262件(男子154・女子108)、2026年の19種目の優勝と2位差、男子エイト歴代(NTT東日本9・日本大学4・トヨタ紡織3)、女子エイト歴代(明治大学5・立命館大学4)、優勝回数の上位(男子: 日本大学29・NTT東日本25・アイリスオーヤマ15 / 女子: 立命館大学20・明治安田生命10・明治大学9)、大学/高校/社会人の内訳、タイムの幅、注記の年(軽量級2019・2022年以降、パラ2024年以降、合併開催2021年、改称2023年)はすべてビルド時集計
- dev(5175)で desktop と 375px を確認。横はみ出しなし、表は積み表示。入門記事の日程表「大会ガイド」と本文「全日本選手権」がガイドへリンク
- article-review: reader-reviewer は1回目「要改善」(高1・中6・低1: 次回日程の案内、概要の分割、Final A の定義位置、節の並び、他種目の導線、タイムの幅、h2 の検索語、リード末尾)→ 反映して2回目「合格」。yomiyasu(lint 95)で4箇所(読点、「歴代の強い団体」、大会名の繰り返し、「トップチーム」)。proofreader は1回目「要改善」(要修正3: 高校の優勝2件が「大学」に入る、新人選手権の優勝クルーが出るという根拠のない文、エルゴ基準のパラ除外)→ 反映して2回目「合格」。2回目の報告の女子の内訳(55/2/51)は校正側の数え違いで、実データの再集計は本文どおり57/2/49
- lint(既存の警告1件のみ)/ vitest 26件 / build 通過、OG 2008枚(`out/og/1fac7ecb730057.png` が記事の画像)
- 残件: 2027年の要項が出たら `schedule.json` の行と、page.tsx の `BULLETIN_YEAR` / `BULLETIN_CHECKED` / JARA の4 URL / 「種目と出場条件」の段落 / `articles.ts` の description を差し替える。年別の結果記事 `all-japan-championship-<YYYY>-results` はまだ無く、足せば自動で節に載る。push は未実施

# ソフト404の通知と検索クエリURLのクロール (2026-11-10)

### 背景
- 2026-11-09 に Search Console から「ソフト 404」の通知。対象は 1 件 `/search?organization=トヨタR.C`(初検出 11/07、クロール 10/29)
- 原因: 団体ページが `/search?organization=トヨタR.C.` にリンクしていて、Google が末尾の「.」を落とした URL で取得。団体名は完全一致で絞るので 0 件になり、200 のまま「該当データがありません」を返した(本番で再現。「.」付きは 3 件出る)
- 同じレポートで「クロール済み - インデックス未登録」343 件のうち 262 件が `/search?…`(`q=選手名` 252・`organization=` 5・`competition+year` 5)、31 件が旧ホームの `/?…`。選手 692・団体 393・種目・大会・年の各ページが検索ページへクエリ付きでリンクしていて、Google が辿っている。検索ページは JS 実行前の HTML が空で、noindex も JS で付く

### Spec / Plan
- [x] 1. `app/robots.ts` に `Disallow: /search?` を足す(クエリ付きの検索 URL だけ。`/search` 自体は残す)
- [x] 2. build で `out/robots.txt` を確認、lint / tsc / vitest、コミット。push はユーザー指示待ち

### 判断
- 存在しない URL は 404 を返していて設定ミスではない。ソフト 404 は 1 件で、もともと noindex の検索結果ページなので実害はない
- 内部リンクは利用者の導線なので消さない。nofollow はヒント扱いで既知の URL の再クロールを止めないので、robots.txt で止める(サイト内検索の結果ページはクロールさせないのが Google の案内どおり)
- 年+大会の検索 URL は `/results/…` へ canonical していたが、静的な `/results` ページへ各所から直接リンクしているので、止めても失うものはない
- 旧ホームのクエリ URL(`/?year=…` 31 件)はもうリンク元がなく、放置で減る。robots では止めない

### Review
- `out/robots.txt` に `Disallow: /search?` が出ること、サイトマップにクエリ付きの検索 URL が無いこと(`/search` 1 件のみ)を確認。lint(既存警告 1)/ tsc / vitest 26 件 / build 通過
- 残件: push 後に本番の robots.txt を確認。次回の定点観測で「クロール済み - インデックス未登録」の `/search?` が減り「robots.txt によりブロック」に移るかを見る。ソフト 404 は GSC の「修正を検証」を押せば消える(押さなくても再クロールで消える)

# X のデータ話題ポスト(設計) (2026-11-19)

### 背景
- X でのグロース案として「Mリーグ成績速報(非公式)」型の名付けを相談された。速報はボートでは年数回しか成立せず公式に勝てないので、データから読み取れる話題(「最後に優勝してからの年数」「続いている連覇」「今年の優勝タイムは歴代何位」など)を決まった型で週1本出す方向に決めた
- 実データで試算: インカレ男子エイトは2009年以降4校しか優勝していない(日本大12回)、立命館大の女子舵手つきフォアは種目新設から9連覇中、2026年の男子エイト優勝タイムは歴代69本中26〜42位

### Spec / Plan
- [x] 1. 設計書 `docs/x-data-posts.md`(投稿の型、話題8種類と見送り2種類、時期と頻度、仕組み、運用の段階、検証、決めてほしいこと、既知の制約)
- [x] 2. `frontend/lib/x-topics.ts` + `x-topics.test.ts`(候補の生成・選択・文面)
- [x] 3. `frontend/scripts/x-topics.ts`(CLI、tsx)と `scripts/x-post.mjs` の `--file` / `--out`
- [x] 4. `.github/workflows/x-data-post.yml` と `.github/x-posts/posted.json`、`X_AUTO_POST` 変数でのゲート
- [x] 5. 検証(vitest、2026年の各月曜で --pick)。workflow_dispatch のドライランは push 後

### 判断
- 文面はテンプレで出す(LLM に書かせない)。数字の並びが主役で、記事の方針(筆者の視点なし・飾りなし)をそのまま当てられる
- 「初優勝」は収録範囲(2009年〜、軽量級統合、開催の無い年)の都合で言い切れないので見送り
- 大学・新人の団体の話題は学生団体に絞る(2021年の全日本選手権と兼催でNTT東日本が大学の優勝になる)
- 投稿履歴は `frontend/` の外に置き、bot のコミットで deploy-cloudflare が走らないようにする

### Review
- 候補は実データで 90 本(遠ざかる年数47・歴代5本19・歴代順位13・団体別優勝数7・優勝回数2・連覇1・着差1)。全日本選手権の着差は団体名が長く上限を超えるので落ちる
- X の上限(重みづけ280)に収めるため、設計から変えた点: 注記を「(収録は2009年以降)」に短縮し収録範囲に左右される話題だけに付ける、並びの大会名を「全日本/社会人/新人/インカレ」に短縮、大会別の歴代順位はタイムを書かず順位と団体だけ、種目別の歴代順位(3大会以上)を追加、団体別優勝数は2団体から出す
- 社会人のシングルスカルは organization に「櫻間 達也（ＮＴＴ東日本Ａ）」と個人名が入るので、並びにはカッコ内の所属だけを出す(`orgLabel`)
- 選び方に weight(歴代の本数・大会の数)を足し、同じ種類の中で題材の厚いものを先にした(PR3 男子ペアが大会前の週に先頭に来ていた)
- vitest 52件(x-topics 20件)、lint(既存警告1)、tsc 通過。2026年の各月曜を順に回し、種類がほぼ順に回ること、大会の前後の週にその大会の話題が出ることを確認
- 2026-11-19: main へ push 済み。X は既存の @regattanavi を使うと決定し、`.env` の鍵を GitHub Secrets に登録(`gh secret set --env-file`)。workflow_dispatch(today=2026-11-23)のドライランは成功(Post/Record はスキップ、summary に本文)。
- 残件: 4週ほど job summary を読んでから `X_AUTO_POST=true`。ハッシュタグは `#ローイング` のみ(変えるなら workflow の `--hashtags`)

# 大会日程ページ `/schedule` (2026-11-19)

### 背景
- 11/7 の SEO 分析で「ローイング 大会日程」「ローイング 大会 2026」「ローイング 国スポ / インターハイ 2026」など日程系クエリの受け皿が無いと分かった。日程は収録 4 大会ぶんが記事の中に点在するだけだった
- JARA の「2026年度大会日程」は国内 13 大会・国際 7 大会。2027 年度は未発表(見出しだけ)

### Spec / Plan
- [x] 1. `data/schedule.json` を拡張: `season` / `nextSeasonNote`、`competitions`(収録 4 大会、既存の読み手用にそのまま)に `area` `course` `alias` を追加、`otherDomestic`(9 大会)と `international`(7 大会)を追加。JARA のページの HTML を取得して名称・日付・会場を 1 行ずつ突き合わせた
- [x] 2. `lib/schedule.ts`: `buildSeasonRows`(開始日 → 終了日 → 渡した順、category のある行にだけ結果ページ)、`listDomesticSchedule` / `listInternationalSchedule` / `seasonInfo`。vitest 6 件追加
- [x] 3. `app/schedule/page.tsx`: 国内大会(日程 / 大会 / 会場 / 関連ページ)と国際大会(日程 / 大会 / 開催地)の表。収録している大会は「大会結果 · 大会ガイド」、それ以外は主催者の「公式ページ」
- [x] 4. OG(`FIXED_OG.schedule`)、サイトマップ、フッター、入門記事と `/results` からのリンク、design-rules §6 に規定を追記
- [x] 5. tsc / lint / vitest / build、dev で desktop 1280 / mobile 375 を確認、コミット。push はユーザー指示待ち

### 判断
- `competitions` に未収録の大会を混ぜない。ホームの帯(`pickFeaturedCompetition`)が「結果を収録中」のまま止まり、X の話題(`lib/x-topics.ts`)も読んでいるため。一覧用は別の配列にした
- オックスフォード盾とジャパンオープンはインカレと併催で、当サイトでは同じ大会ページに結果がある。`otherDomestic` の行に `category: 全日本大学選手権` を持たせ、同じ結果ページへ送る
- 「開催中」「終了」「あと N 日」は出さない。静的ビルドで、オフシーズンは再ビルドが空くとラベルが古くなる。行の違いは「収録済みか」というデータの事実だけ
- ヘッダーのナビは増やさず、フッターと文中リンクにした。ホームも触らない(入口 4 つを保つ)
- 社会人とインカレの `url` を、年度トップから各大会のページ(`2026society.html` / `2026intercollege.html`)に変えた。ホームの帯がガイドの無い大会で使うリンク先がより具体的になる
- インターハイは JARA のページにリンクが無いので「–」のまま(主催者ページを推測で足さない)

### Review
- `/schedule` を新設。title は「ローイング（ボート）大会日程 2026年度 | 全日本・インカレ・インターハイ・国スポの開催日と会場」。通称(インカレ・インターハイ・国スポ・全中・高校選抜)と開催地は 13px の補足で添えた
- スマホで直したもの: `static-table` は狭い幅で td が flex になり、セルの中身が複数の要素だと左右へ離れる(コース名と開催地、「大会結果」と「大会ガイド」が分かれた)。値を 1 つの span にまとめた。補足は `whitespace-nowrap` で途中で折り返さない
- デザインの自己点検(§9 の 1〜12): 該当なし。新しい色・箱・ボタンは足していない。th 12px / td 14px / 補足 13px `rgb(111,111,111)` を computed style で確認
- 検証: vitest 52 件、lint(既存警告 1)、tsc、`npm run build`(`out/schedule.html`、サイトマップ 1 件、OG 2,008→2,009 枚)。dev で内部リンク 6 本が 200、公式ページ 9 本と高校選抜の外部リンクが 200、結果ページ 4 本は本番で 200。横はみ出しなし(375px で表 335px)
- ビルドの注意: 1 回目の `next build` が「Next.js に既知の脆弱性がある」という警告で止まった(再実行で通過)。`npm audit` で確認すると next 16.4.2 に moderate 2 件(GHSA-mfr8-8qww-v76h、GHSA-vc7v-qv4w-wrv8、修正は 16.4.6)。どちらもサーバー側の `use cache` の話で、静的エクスポートのこのサイトでは実行されないが、別件で上げる
- 残件: push。JARA が 2027 年度の日程を出したら `schedule.json` の `season` / `nextSeasonNote` と 3 つの配列を入れ替える(JARA は年度替わりに `/race/current/` の各大会ページを `/race/<年>/` へ移すので、入れ替え前は公式ページのリンクが切れる)。効果は GSC で「ローイング 大会日程」「ローイング 大会 2027」の表示を見る

# Next.js 16.4.2 → 16.4.6 と本番依存の脆弱性対応 (2026-11-19)

### 背景
- `/schedule` の作業中、ローカルの `npm run build` が 1 回目だけ「Your version of Next.js is affected by a known security vulnerability」(SecurityFatalError)で止まった。`npm audit --omit=dev` では next 16.4.2 に moderate 2 件(GHSA-mfr8-8qww-v76h、GHSA-vc7v-qv4w-wrv8、対象 16.2.0〜16.4.4)、ほかに high 3 件

### Plan
- [x] 1. `next` と `eslint-config-next` を 16.4.6 に上げる(どちらも版を固定している)
- [x] 2. `npm audit --omit=dev` を取り直し、残った high の経路を調べる。patch / minor で直るものは直す
- [x] 3. tsc / lint / vitest / build。ビルドが 1 回で通ること、`out/` の件数が変わらないこと
- [x] 4. `npx serve out -l 5177` で 6 ページを確認
- [x] 5. コミット。push はユーザー指示待ち

### 判断
- high 3 件はどれも間接依存で、親が許している範囲の中に修正版があった。`npm update lodash nanoid source-map-js` で lock だけを動かした(`package.json` の変更は next と eslint-config-next の 2 行)
  - lodash 4.17.23 → 4.18.1: recharts(`/search` のグラフ)から入る。recharts は `lodash/omit` などを import していて、クライアントの JS に入る唯一の件
  - nanoid 3.3.16 → 3.3.20、source-map-js 1.2.1 → 1.2.3: next が依存する postcss から入る。ビルド時に CSS を処理するだけで、`out/` には入らない
- 開発用の依存(vitest・wrangler・satori・typescript-eslint)の audit は今回の範囲外にした。vitest は 2 → 5、satori は版の付け替えと、major の更新が要るものが混ざる

### Review
- `npm audit --omit=dev` は 4 件(moderate 1・high 3) → 0 件
- ビルドを止めていたのは Next.js の「エージェント向けのアップグレード通知」(`node_modules/next/dist/lib/upgrade/nudge.js`、既定で `experimental.agentUpgrade: 'security'`)。AI エージェントが `next build` / `next dev` を実行し、入っている版に勧告があるときだけ 1 回エラーで止め、5 分以内の再実行は通す。エージェントでも端末でもない実行(GitHub Actions の `npm run build`)は通知を出さずに進むので、deploy-cloudflare が止まる心配は無かった。止まりうるのは、Claude がビルドを回す場面(ローカルの作業と、結果記事のクラウド routine)
- 検証: tsc、lint(既存の警告 1 件のみ)、vitest 52 件、`npm run build` は 1 回目で完走(警告なし)。`out/` は 14,274 ファイルのまま(`_next/` 以外のパスは完全一致、`_next/` は 160 件のまま)、OG は 2,009 枚のまま。`npm ci --dry-run` で lock の整合も確認
- ブラウザ(`out/` を serve): `/`、`/search?year=2025`、`/results/2026`、`/schedule`、`/articles/what-is-rowing`、`/athletes` の title・h1・本文が出て、コンソールエラーなし。`/search?year=2025` でグラフを開き、棒グラフ 2 つ(棒 16 本)が描けることを確認(lodash の更新の影響なし)
- 残件: push。開発用の依存の audit は 20 件(critical 2・high 4・moderate 14)が残る。範囲内で直るもの: brace-expansion・picomatch・minimatch(typescript-eslint 経由)、undici(wrangler → miniflare 経由)。major が要るもの: vitest 2 → 5(tinypool・vite・esbuild・@vitest/mocker・vite-node)、satori(fflate)。どれもテスト・lint・OG 生成・デプロイの道具で、配信する `out/` には入らない

# 開発用依存の npm audit 20 件の整理 (2026-11-19)

### 背景
- 95f9c32 で本番依存の audit は 0 件になった。開発用の依存に 20 件(critical 2・high 4・moderate 14)が残っている。どれもテスト・lint・OG 生成・デプロイの道具で、配信する `out/` には入らない

### Plan
- [x] 1. `npm audit` を取り直して現状を確かめる
- [x] 2. 親が許す範囲に修正版があるもの(brace-expansion・picomatch・minimatch・undici)を `npm update` で直す
- [x] 3. vitest 2 → 5 を調べて判断する(移行ガイド、`vitest.config.ts`、テスト 4 ファイル・52 件)
- [x] 4. satori(fflate)を調べて判断する。audit の示す 0.32.0 への付け替えには従わない
- [x] 5. tsc / lint / vitest / build / `cf:check` / `npm ci --dry-run`
- [x] 6. コミット。push はユーザー指示待ち

### 判断
- 範囲内の更新(lock だけ): brace-expansion 1.1.12 → 1.1.22、picomatch 4.0.3 → 4.0.7、typescript-eslint 一式 8.72.0 → 8.73.0(minimatch 10.2.6 → 11.0.9 が付いてくる)、wrangler 4.151.3 → 4.165.0(miniflare と undici 7.29.1 → 7.30.1)。undici は miniflare が版を固定しているので、wrangler を上げる以外に直す道が無い。`package.json` の `^4.151.3` はそのまま
- vitest は `^2.1.9` → `^5.1.1` に上げた(tinypool・vite・esbuild・@vitest/mocker・vite-node の 6 件が消える)。テストは `describe` / `it` / `expect` しか使っておらず、移行ガイドの破壊的変更(`clearMocks` の既定、await の無い非同期アサーション、`vi.mock` の位置など)に当たる箇所が無い
  - vitest 5 は vite を peer で要求し、vite 8 が `@types/node` の `>=22.12.0` を求める。固定していた `@types/node` を 22.10.2 → 22.20.5 に上げた(CI も手元も Node 22)
  - 2 系が入ったままだと npm が peer の衝突で止まるので、`npm uninstall vitest` → `npm install -D vitest@^5.1.1` の順で入れた
  - `vitest.config.ts` を `vitest.config.mts` に改名した。vite 8 が「CommonJS として読むファイルに ESM の構文がある」と警告を出すため。`tsconfig.json` の `exclude` も合わせた
- satori は最新の 0.63.2 が fflate を 0.7.3 に固定していて、上げ先が無い。`package.json` の `overrides` で fflate を修正版の 0.7.5 に寄せた。勧告(GHSA-px8p-9vwx-vf98)は `unzipSync` が壊れた ZIP64 で止まらなくなる件で、satori と opentype.js が呼ぶのは WOFF を展開する `inflateSync` だけ、入力も手元の @fontsource のフォントなので実害は元から無い。それでも寄せたのは、audit を 0 件にしておくと次の勧告に気づきやすいから。satori が固定を外したら `overrides` を消す

### Review
- `npm audit` は 20 件 → 0 件(`--omit=dev` も 0 件のまま)
- 変更は `package.json`(vitest・`@types/node`・`overrides` の 3 か所)、`package-lock.json`、`vitest.config.mts`(改名のみ)、`tsconfig.json`(`exclude` の 1 行)。lock のパッケージ数は 679 → 674(追加 71・削除 76・版の変更 40)。追加は wrangler 4.165.0 と vite 8 が抱える依存(cloudflare の SDK、rolldown ほか)、削除は vitest 2 系の一式(rollup・esbuild 0.21・tinypool ほか)
- 検証: tsc、lint(既存の警告 1 件のみ)、vitest 5.1.1 で 52 件、`npm run build` は 1 回で完走(警告なし)、`npm run cf:check`(wrangler 4.165.0 の dry-run、`out/` を読んで終了)、`npm ci --dry-run`
- 出力: `out/` は 14,274 ファイル(`_next/` 以外のパスは完全一致)、OG は 2,009 枚で、sha256 が更新前と全件一致(fflate の差し替えで画像は変わらない)。`out/` を serve して `/`、`/schedule`、`/search?year=2025` の表示を確認
- 残件: push(本番デプロイで wrangler 4.165.0 が初めて実際の `wrangler deploy` を回す。dry-run は通っているが、デプロイの結果は Actions で見る)

# ホームの見た目を整理(2026-11-29)

### 背景
- ユーザーから「https://regattanavi.jp/ がごちゃっとして見える」。本番を 1440 / 1280 / 768 / 375px で見て原因を数えた
  - 上の入口は 4 列(250px、左端 0 / 290 / 580 / 870)、下の一覧は 3 列(347px、左端 0 / 387 / 773)。列の左端が上下でそろわない
  - 下の 3 列は行数が 3 / 5 / 1、行の高さが 53 / 77 / 101px と混ざり、罫線の高さが列ごとにずれる。原因は 347px の列に長い大会名(併催は 54 字)が 2〜3 行で折り返すこと
  - 入口の下罫線が 4 本に切れている。メイン領域の横罫線は 14 本
  - 「2009〜2026年・70大会」が見出しの下と「大会結果」の下に 2 回出る。/about へのリンクも 2 つ(「収録データについて」と「はじめての人へ」)
  - 「記事の一覧」が記事と同じ行の形で並び、5 本目の記事に見える
  - 768〜1000px ではヘッダーのロゴとナビが 2 行に折れる(「レガッタナ/ビ」「大会結/果」)

### Spec / Plan
- [x] 1. 入口 4 つと下の一覧を同じ 4 分割の格子に載せる。下は 2 列(最近収録した大会 / 新しい記事)にして、右の列の左端を入口の 3 つ目とそろえる。列の間は gap でなく内側の余白で取り、入口の下罫線を 1 本につなぐ
- [x] 2. 一覧は 4 行ずつ。併催の大会名は先頭の大会名+「ほか◯大会」(`splitCompetitionName`、リンクの title に正式名)。PC では全行 1 行に収める
- [x] 3. 「記事の一覧」を行から外し、見出しの右に「一覧」リンク(大会側も /results へ同じ形)
- [x] 4. 見出し下の件数の行から、入口と重なる「2009〜2026年・70大会」を外す
- [x] 5. 「はじめての人へ」の列を外す(行き先の /about は見出し下の「収録データについて」とヘッダー・フッターの「レガッタナビとは」に残る)
- [x] 6. ヘッダー: ロゴとナビを折り返さない。768〜1023px ではタグラインを隠す
- [x] 7. `docs/design-rules.md` のホームの骨格の記述を更新
- [x] 8. 検証: dev で 1440 / 1280 / 768 / 375、computed style で列の左端と行の高さ、tsc / lint / vitest / build。コミット(push は指示待ち)

### 判断
- 入口 4 つを最初に置く構成(2026-11-04 のユーザー判断)と、入口の下の記録検索への 1 行(スマホではメニューが閉じているため)は変えない。「次の大会」の帯もそのまま
- 「はじめての人へ」は 2026-10-31 に /about 専用にした欄。リンク 1 本のために 3 列目を作っていて、行き先は同じ画面にもう 1 つある。外した。報告して、戻すかどうかはユーザーの判断に任せる
- 計画に無かった追加: スマホ(≤640px)では題名の下に日付・件数を積んだ(右に置くと題名が 2 行に折れて末尾 1〜2 字が残るため)。フッターのコピーライトが 1280px で「レガッタナ/ビ」と折れていたので折り返しを止めた
- `text-wrap: balance` は試して外した。日本語では語の途中(「ロ/ーイング」)で折れる

### Review
- 変更: `app/page.tsx`(格子・一覧・件数の行)、`components/SiteHeader.tsx`(折り返し止め、768〜1023px でタグライン非表示)、`app/layout.tsx`(コピーライトの折り返し止め)、`docs/design-rules.md`(§6 にホームの格子とヘッダー・フッター、§9-1 の骨格の記述)
- 実測(dev 5175、computed style):
  - 1440 / 1280px: 入口の左端 160 / 440 / 720 / 1000(1280px では 80 / 360 / 640 / 920)、一覧の左端 160 / 720(80 / 640)。右の列が入口の 3 つ目とそろう。一覧の行は 8 行とも 53px(前は 53 / 77 / 101px が混在)。ページの高さは 900px に収まる
  - 768px: ヘッダーが 1 行(高さ 58px、ロゴ右端 143、ナビ 231〜728)。一覧は 1 列で全行 1 行
  - 375px: 横はみ出しなし。一覧の行は 76px(題名+日付)で、2 行に折れる題名は 8 本中 1 本(インカレの結果記事)。「一覧」リンクは高さ 40px
  - メイン領域の横罫線は 14 本 → 10 本(入口は 1 本に見える)、太字の見出しは 7 → 6
- §9 の 1〜12 を点検。直した番号: 6(行の高さと列の左端をそろえた)、8(ロゴ・ナビ・コピーライト・題名の折り返し)、9(同じ数字と同じ行き先の重複を外した)。ほかは該当なし
- 検証: tsc、lint(既存の img 警告 1 件のみ)、vitest 52 件、`npm run build`(OG 2,009 枚)。`out/index.html` のメイン領域にリンク 16 本、行き先はすべて実在。「はじめての人へ」が無いこと、「2009〜2026年」が 1 回だけであることを確認
- 残件: push(ユーザー指示待ち)。「はじめての人へ」を戻すかどうかの判断

## 2026-12-12: 人名入りの団体ページ(「川村 海（関西電力Ｂ）」など49件)を直す

### 原因
- `scripts/jara/update_results.rb` の `split_crew_and_organization` が半角の「( )」しか分割しない。2026年の社会人選手権のシングルスカル6種目は、JARA の表記が全角の「（ ）」で、選手名と団体名の両方に「選手名（団体名Ａ）」が入った(49件)
- そのため `/organizations/<選手名（団体名）>` が49ページできてサイトマップに載り、`isAthleteRecord`(crew_name === organization を除外)でこの49件は選手ページからも落ちていた
- 同じ大会は団体名の英字も全角(「ＮＴＴ東日本」)。かっこを分割するだけだと NTT東日本・富士フイルムBI秋田・勘八峡・昇龍RC が全角と半角の2ページに分かれる

### Plan
- [x] 1. 取り込み: 全角の「（ ）」も分割する。団体名の全角英数字を半角にそろえてから末尾のクルー記号を落とす。テストを足す
- [x] 2. データ: 2026.json の該当行を直したスクリプトと同じ規則で書き換える(ID は変えない。次回の取り込みでキーが一致する)。既存の「ＮＴＴ東日本」4行も NTT東日本 へ
- [x] 3. リダイレクト: 旧 `/organizations/<選手名（団体名）>` 49件と `/organizations/ＮＴＴ東日本` を正しい団体ページへ 301(`public/_redirects`)
- [x] 4. 検証: Ruby のテストと validate_results(コンテナ)、vitest、build。out/ に人名入りの団体ページが無いこと、リダイレクト先がすべて実在すること、選手ページが増えたこと。コミット(push は指示待ち)

### Review
- 変更: `scripts/jara/update_results.rb`(全角かっこの分割、団体名の全角英数字を半角に)、テスト2件、`frontend/data/results/2026.json` の53行(人名入り49行+「ＮＴＴ東日本」4行。crew_name と organization だけ、ID は不変)、`frontend/public/_redirects` に団体ページの301を50件
- 検証: Ruby のテスト 9件・validate_results(コンテナ)、vitest 52件、`npm run build`(OG 1,967枚)。out/ に人名入り・「ＮＴＴ」の団体ページは0、リダイレクト50件の転送先はすべて out/ に実在し、転送元は残っていない。サイトマップは 2,010→1,968(団体 392→344、選手 692→697)。川村 海・浅井 奏音・櫻間 達也などの選手ページが新たにでき、北野上 隼人のページに社会人選手権の記録が載った
- `frontend/lib/x-topics.ts` の `orgLabel` / `athleteDisplayName` は不良データ向けの読み替え。直ったデータでは素通りするので残した
- リダイレクトの動作は wrangler dev がこの Mac で動かないため、本番反映後に curl で確かめる
- 残件: push(ユーザー指示待ち)

## 2026-12-12: インターハイの収録と団体の棲み分け

仕様: `docs/interhigh-spec.md`(高校生の選手ページを作って検索に出す、団体の台帳を作る、2024・2025 年から入れる。ユーザー合意済み)

### Plan
- [x] 1. 距離(`distance_m`、無ければ 2000)とローダーの分割(`data/interhigh/` を読めるように)。既存データで見た目が変わらないことを確認
  - `allResults()` は既定で 2000m の行だけを返し、インターハイを見せるページだけが `{ includeShortCourse: true }` を渡す形にした(記事・歴代記録・ベストタイムなど、種目名だけで最速を探す集計に 1000m が黙って混ざらないように)
  - 検証: tsc・lint、vitest 58件(新しく `lib/interhigh-loader.test.ts`)、build。out/ の 1,974 ページの本文は前のビルドと同一(サイトマップの lastmod だけ差)。out/ を配信して検索ページ(年あり・なし)が動き、コンソールエラーなし
- [x] 2. 団体の台帳 `data/organizations.json` を今の約 340 団体で作り、団体一覧を台帳の種類で分ける
  - 344団体を推測で埋め、三重選抜を都道府県選抜、熊本学園大学付属中高を高校に直した。種類と推測は `lib/organizations.ts`(`isStudentOrganization` もここへ移し、results-core から再エクスポート)
  - 全日本選手権ガイドの独自の高校判定(「学園」で熊本学園大学を高校にしていた)も台帳に寄せた。記事の数字は変化なし
  - 「台帳の団体がすべてデータにある」はテストにしない(デプロイ前にテストが走り、JARA の訂正で団体名が消えると大会期間中の公開が止まるため)
  - 既存データの表記ゆれ(トヨタRC/トヨタ自動車RC、明治安田/明治安田生命 など)は URL が変わるので触っていない。JARA の取り込みの慶応→慶應の名寄せも Ruby 側のまま(台帳の別表記へ寄せるかはステップ3で決める)
  - 検証: tsc・lint・vitest 64件、build。前のビルドと本文が変わったのは /organizations だけ(2団体の移動と「都道府県選抜」の欄)
- [x] 3. 2024・2025 年のインターハイの取り込み(記録報告書 PDF の決勝表、別表記の寄せ、同姓同名の検査)
  - 2024 年は高校総体サイトがメンテナンス画面へ転送されて取れず、代わりに 2026 年を入れた(2025・2026 年、各 36 行)。仕様 §3 を更新
  - `scripts/import-interhigh.ts` + `lib/interhigh-parse.ts`(テスト付き)。PDF の日付が --year と違えば止める、台帳と都道府県が食い違えば止める、決勝の着順が 1〜6 でなければ止める
  - 台帳: 新しい学校 31、都道府県を足した既存の学校 18。台帳の書式(区切りの後ろの空白)を取り込みの書き出しでも保つ
  - 同姓同名の検査を `lib/interhigh-loader.test.ts` に足した(0 件)。既存の選手とつながったのは 伊藤 大陽(美方高校)と 松吉 花心(若狭東高校 → 2026 年 関西電力)
  - 検証: tsc・lint・vitest 69件、build。ページの本文は前のビルドと同一(各ページは既定で 2000m の行しか読まない)。インターハイの年ごとのデータは検索ページ用に別のチャンク(約 11KB ずつ)
- [x] 4. ページ: 団体ページの欄分け、選手ページの所属の移り変わりと距離別の自己ベスト、大会の分類「インターハイ」、/schedule
- [x] 5. 検証(Ruby・TS のテスト、build、out/ の件数とリンク先)。段階ごとにコミット、push は指示待ち

### Review(ステップ4・5、2026-12-15)
- 増えたページ 65: 大会 2、種目 12、団体(高校) 30、選手 21。既存で中身が変わった選手ページは 伊藤 大陽 と 松吉 花心
- 既存ページの変化: 団体ページすべてに「団体 · 種類 · 都道府県」の行。大会ページの末尾の「予選・敗者復活戦を含む全結果は…」(収録は Final A・B だけなので誤り)を「種目や団体で絞り込む場合は…」に。種目ページは Final B が無ければ「Final A の…」。統計 dl の数字が dd の既定余白で右へずれていたのを直した
- 前からあったリンク切れ(JO・パラ種目 → /records、4 URL・59 ページ)も直した
- 検証: tsc・lint・vitest 78件、build(OG 2,032 枚)。out/ の内部リンク 57,729 本とサイトマップ 2,033 件、OG 画像に欠けなし。/records の本文は前のビルドと同一。1280px / 375px で 大会・団体・選手・団体一覧・検索・ホーム・日程・about を確認、横はみ出し・コンソールエラーなし
- docs/design-rules.md §9 の 1〜12 を点検。直した番号: 6(団体ページの見出し上の余白、都道府県の小見出しの余白)。ほかは該当なし
- 残件: push(ユーザー指示待ち)。2024 年のインターハイ

## 2026-12-27: 「2位との差」を外し、ホームに最新大会の優勝クルー

- [x] 大会ページ先頭の「優勝クルーと2位との差」(横棒図 GapBars)を「種目別の優勝クルー」の表に替えた(種目 / 優勝クルー / タイム / 前年の優勝団体・連覇)。`components/results/gap-bars.tsx` は削除、表は `components/results/champions-table.tsx` に切り出してホームと共用
- [x] ホームのデータの入口の下に「最新の大会の優勝クルー」。最新は取り込み順でなく `data/schedule.json` の日程で、終わった大会のうち収録済みで最後に終わった1件(`pickLatestFinished`、テスト付き)。いまは第67回全日本新人(7種目)
- [x] 検証: tsc・lint・vitest 81件、build。out/ を配信して 1280px / 375px でホームと大会ページを確認(横はみ出しなし、ホームのリンク 27 本すべて 200、スマホの種目リンク 40px)
- docs/design-rules.md §9 の 1〜12 を点検。直した番号: 1(§9 #1 のホームの骨格に優勝クルーの表を追記)、6(全幅だと3列が間延びするので表を 760px に、スマホで大会名が「新人ロ/ーイング」と切れるのを「第67回」の後ろでだけ折り返すように)
- [x] 記事からも「2位との差」を外した: 全日本・新人ガイドの表の列と説明、新人ガイドの節「接戦だった決勝」、インカレ・新人の 2026 年結果記事の表の列・リードの「〜差で抑えた」・「最も競ったのは」の文、3記事の description、各ガイドの「年別の結果記事」の案内文。結果記事の routine が使う `.claude/skills/results-article/SKILL.md` の表の構成からも外した
  - 残したもの: 決勝の全着順の表の「1位との差」(大会ページの種目別の結果と同じ)、新人 2026 の男子エイトの2位争い・女子クォドの1〜4位の幅の文、X 投稿の話題(`lib/x-topics.ts` の closest_margins)
  - 検証: tsc・lint・vitest 81件、build。out/ の5記事に「2位との差」「接戦」なし、新人ガイドのリンク 57 本すべて 200

## 2026-12-27: 図を足す(モノクロすぎるという指摘への対応)

- [x] 団体ページに「年ごとのメダル数」(積み上げ縦棒、2009年〜)。メダルを取った年が2年以上ある 106 / 374 団体に出る
- [x] 大会ページに「団体別のメダル数」(男女別の横棒)。メダル2つ以上の団体が3つ以上ある 61 / 72 大会に出る。2026年の新人・インターハイは分散していて出ない
- [x] ホームに「通算の優勝回数」(男女別の上位5)。最新大会の表の右。団体名は当時の名前ごとに数え、注記を添えた(明治安田生命と明治安田など)
- [x] インカレのガイドに男子エイトの優勝回数の横棒
- やめた案: 選手ページのタイムの折れ線(同じページの「大会をまたいだ比較には向かない」と矛盾。順位の推移の図はすでにある)、優勝クルーの表の青い「1」(全行同じで飾りになる)
- [x] 前からの崩れ: 団体ページの統計 dl がスマホで「3位」だけ右にずれていたのを直した
- docs/design-rules.md §9 の 1〜12 を点検。直した番号: 1(ホームの骨格に図を追記)、6(団体ページの凡例と棒の数字の間)

## 2026-12-27: 今の青を広げる(独立したサブエージェントのデザインレビューを受けて)

- [x] 団体・選手ページの「優勝」の数字を青(0回は墨)、ヘッダー最上部に4pxの青い線
- [x] 検索の図: 金メダル数を青、メダル数は優勝(青)+2〜3位(灰青)の積み上げ。描画アニメーションは切った
- [x] Final B の順位バッジを全順位とも薄灰(種目・検索・選手ページ)
- [x] スマホのホームの入口を2×2にし、最新の大会を最初の画面に入れた
- [x] 仕上がりのレビュー(別のサブエージェント): 色は一貫、止めるべき崩れなし。指摘から2つ直した
  - 大会ページの「Final Bも見る」が Final B の無い種目にも出ていた → 種目ごとに判定
  - インターハイの成績もある高校で、年ごとのメダル数の図と統計欄の数が合わなく見えた → 図題に対象の大会を書いた
- 残件(レビューの指摘、前からあるもの): スマホの順位の推移で最新のレースが右に隠れる / 検索の Top8 が同数の団体を黙って切る・団体名が欠けて見える / 見出しが「ローイ/ング」と折れる / 大会ページのボタン2つの高さがずれている / スマホの表の枠の繰り返しが長い

## 2026-12-27: ロゴを作り、フォームを青にする

- [x] 「レガッタナビ」全文字のロゴ(案A・太め)をヘッダーとOG画像に入れた。形の元は `frontend/components/brand/logo.json`、下書きと変換は `design-concepts/logo-2026-12-27/`(git 管理外)
- [x] favicon・apple-touch-icon の地を墨から青に
- [x] 主ボタン・性別の選択・ページ番号を青地に、条件を入れた欄とチップの枠を青に
- [x] /about の検索画面の画像を今の画面に差し替え
- 残件: X(@regattanavi)のアイコンとヘッダー画像は手動で差し替え

## 2026-12-27: 「レガッタナビとは」に更新履歴を載せる

- [x] データについての下に、月と1行の更新履歴を6件(`frontend/lib/releases.ts`)。並び順とリンク先はテストで確かめる
- [x] 載せる基準を design-rules.md §6 に、結果記事を公開するときに1行足す手順を results-article に書いた
- 変更履歴をすべて X に流すことはしない。更新履歴に載せるものだけを、案を見てもらってから投稿する

## 2026-12-27: 部品の一覧ページ(開発環境だけ)

- [x] `/design` に色・文字・ロゴ・ボタン・フォーム・順位バッジ・統計・表・図・一覧を実物で並べた(`frontend/app/design/page.dev.tsx`)
- [x] 本番ビルドの out/ とサイトマップに出ないことを確認(`pageExtensions` で除外)
- 検索ページの棒グラフ(Recharts)は載せていない。search-page.tsx の中に直接書かれていて、単体で読み込めないため

## 2026-12-27: 部品のデザインレビューの反映

- [x] フォーム: 書体の継承、選択欄の矢印、入力欄の枠(3.45:1)、必須の表示、送信ボタンを常に押せるように、0件の表示、ページ番号の `aria-current`、スマホの押せる高さ 40px
- [x] スマホの表: 箱の積みをやめて `.is-rows` に。種目ページは1クルー 159px+すき間10px → 49px
- [x] `/design` に 0件・読み込み中・エラー・送信完了・候補リスト・`.static-table`・パンくずを追加
- 確認: PC の種目・歴代記録・団体ページは変更前と画素の差なし。lint 0 error、テスト 89 件、ビルド成功
- 残り(急がない): タイムの右寄せの統一、種目ページのパンくずと見出しの間、性別ボタンの角丸、検索の図の「金メダル」

## デザインレビューの残りとホームの並び替え(2026-12-27)

- [x] 大会ページの種目別のクルー名・優勝クルーのリンクをスマホで40px に、2つのボタンの高さをそろえる
- [x] タイムの列を見出しごと右寄せ、パンくずと見出しの間を20px に
- [x] 年度ページの表を `ChampionsTable` にして種目・クルーへつなぐ
- [x] 検索: 性別ボタンを radius 4、「金メダル」を「優勝」に、8番目と同数の団体の数を図の下に
- [x] 選手ページの順位の推移を、スマホで最新のレース側から見せる
- [x] 768px 以下の入力欄を16px に(iPhone の自動拡大を防ぐ)
- [x] ホームの先頭を最新の大会の優勝クルーに。入口はその下、開催中・結果待ちの帯だけ上に出す
- [x] データの入口を「データを探す」の一覧にして優勝クルーの表の下へ(全幅の帯は表の続きに見えたため)。記録検索も項目に入れた

## 結果の取り込みを大会のない時期は週1回にする 2026-12-27
- 原因: GitHub の定期実行が間引かれ、毎時の設定でも実際は2〜6時間おき。期間外は「12時台(UTC)の回だけ」と決め打ちしていたので、ほとんどの日に取り込めていなかった
- [x] 期間外は週1回、月曜(JST)になって最初に動いた回で取り込む(`weekly_import_done.sh`)
- 大会期間中は今の定期実行のまま。約50分ごとに次の回を起動する仕組みも作ったが、日曜の決勝を同じ日の夕方に取り込めた実績があり、過剰なので外した
- [x] push 後、次の月曜の回で取り込みが動くことを確かめる(2026-12-28 0:56 JST に実行、以降の回は省略)

## 大会結果の告知を X に出す 2026-12-27
- [x] 文面を作る `frontend/lib/x-results.ts` と CLI、テスト8件。2026年の4大会の文面を確認
- [x] ワークフロー `x-results-post.yml`。取り込みのワークフローが大会の最終日〜2日後に起動し、本番に載ってから投稿する。設計は `docs/x-results-posts.md`
- [x] 自動投稿はまだしない(変数 `X_RESULTS_POST` 未設定)。文面を Issue に出し、確認してから手で投稿する
- [x] GitHub 上で新人選手権の日付で試し、下書きの Issue が出ること、2回目は増えないことを確認。取り込みからの自動起動と実際の投稿は次の大会で確かめる

## 大会日程の取り込み 2026-12-28
- [x] `scripts/jara/update_schedule.py`: 協会の日程ページから `schedule.json` の更新案を作る。2019・2021〜2026年度の実ページで読み取りを確認、テスト9件
- [x] `update-schedule.yml`: 毎週月曜に確かめ、違いがあればブランチと Issue で知らせる。main には入れない
- [x] 年度替わり: 前の年度の収録大会を `previousCompetitions` に残し、ホームの「最新の大会」が消えないようにした
- [x] 収録の無い年の結果を引くと全年が返り、開催前の大会に404の結果リンクが付く不具合を直した(2027年度を仮に入れたビルドで発見)
- [x] 2026年・仮の2027年の両方で、テスト99件・型・lint・ビルド・リンク切れなしを確認
- [x] push 後に GitHub 上で手動実行し、「日程は変わっていません」で終わることを確認(2026-12-28)
- [ ] 違いがあるときの Issue とブランチの作成は GitHub 上では未確認。2027年度の発表時に実物の更新案を見る

## 団体ページに「出場したレース」 2026-12-28
- [x] 年 → 大会 → レースの一覧を足し、年度別戦績の表は年の行(優勝・2位・3位の回数)にまとめて外した
- [x] 早稲田・明治・富山国際・NTT東日本で、表の行数と元データの件数が一致。団体ページのリンク切れなし。1280px / 375px で確認
- クルー種目の漕手の氏名はデータに無い。協会の結果ページには2022年以降だけ載っている(2010・2015〜2019年は無い)。取り込むかはユーザーの判断待ち

## 歴代記録を並びの末尾へ 2026-12-28
- [x] ヘッダー・フッター・ホームの「データを探す」で、歴代記録をデータの入口の最後に移した(需要が少ないため。ユーザーの指示)

## 漕手の氏名の取り込み 2026-12-28
- [x] 協会の結果ページから、2022年以降の Final A・B のクルー種目の漕手(シートと氏名)を取り込む(1,705クルー)。身長・体重・カナは取り込まない
- [x] 結果の JSON とは別の `frontend/data/crews/<年>.json` に置く(検索ページの読み込みを重くしないため)
- [x] 団体ページの「出場したレース」と種目別の結果ページに出す。同姓同名があるので選手ページへはつなげない
- [x] 自動取り込み(update-jara-results.yml)でも漕手を更新する
- 照合: 別実装の読み取りと5年分すべて一致。人数は艇の種類と一致。既存の結果データは変化なし
- 協会のサイトは続けて取ると接続が切れることがある。過去分をまとめて取り直すときは `--request-delay 1.5` 程度にする
