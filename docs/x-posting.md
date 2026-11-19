# X(Twitter)ポスト環境

`scripts/x-post.mjs` でCLIからXへポストできる。依存パッケージなし。

## セットアップ(済み。鍵を作り直すときの手順)

アカウントは @regattanavi(表示名「レガッタナビ」)。鍵はリポジトリ直下の `.env` と GitHub の Secrets に入れてある(2026-11-19)。

1. **Xアカウント**: @regattanavi にログインする
2. **開発者登録**: そのアカウントでログインした状態で https://console.x.com (Pay Per Use)にアクセスする
3. **アプリ作成と権限設定**: Developer Portalでプロジェクト/アプリを作成し、
   User authentication settings で **Read and write** を有効にする
   (App permissionsがReadのままだと投稿できない。変更後はトークン再生成が必要)
4. **キー取得**: 以下の4点を生成して控える
   - API Key / API Key Secret(Consumer Keys)
   - Access Token / Access Token Secret(自アカウント用、Read and write)
5. **設定**: リポジトリ直下の `.env` に貼り付ける(`.env` はgitignore済み)。GitHub の Secrets も同じ名前で更新する(`grep '^X_' .env | gh secret set --env-file -`)

```
X_API_KEY=...
X_API_SECRET=...
X_ACCESS_TOKEN=...
X_ACCESS_SECRET=...
```

## 使い方

```bash
# 内容の確認だけ(投稿しない)
node scripts/x-post.mjs --dry-run "本文"

# 投稿する
node scripts/x-post.mjs "本文"

# 改行つきの本文をファイルから読む。--out に { id, url } を書く(週1のデータ話題のワークフローが使う)
node scripts/x-post.mjs --file post.txt --out result.json
```

週1本のデータの話題は `.github/workflows/x-data-post.yml` が自動で出す(`docs/x-data-posts.md`)。Secrets は登録済みで、リポジトリ変数 `X_AUTO_POST` を `true` にすると投稿が始まる。

成功するとポストのURLが表示される。

## 注意

- 課金は Pay Per Use(従量)。上限や単価は console.x.com で確認する
- 認証情報をコミットしないこと。`.env` の置き場所はリポジトリ直下のみとする
- 文字数はスクリプトが素朴にカウントして警告するだけなので、全角140字前後の長文は投稿前に確認する
