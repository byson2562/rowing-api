import type { MetadataRoute } from "next";

import { siteUrl } from "../lib/site-url";

// output: export では Route Handler を静的と明示する必要がある
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // 絞り込み付きの検索URL(/search?q=… など)はクロールさせない。選手・団体・種目・大会の各ページから
      // 1,000本以上リンクしていて、中身は JS で描く noindex のページ。Google が辿って数百件を
      // 「クロール済み - インデックス未登録」にし、末尾の「.」を落とした団体名のURLはソフト404になった(2026-11)。
      // /search 自体(クエリなし)は引き続きクロールできる。
      disallow: "/search?"
    },
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
