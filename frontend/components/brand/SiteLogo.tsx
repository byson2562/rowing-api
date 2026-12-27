import logo from "./logo.json";

// 「レガッタナビ」のロゴ。favicon の「レ」と同じ、均一な太さの直線と水平に切った端で描いた文字。
// 形は logo.json が唯一の元(OG画像の scripts/generate-og.mjs も同じファイルを読む)。色は親の文字色に従う
export default function SiteLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${logo.width} ${logo.height}`} fill="currentColor" role="img" aria-label="レガッタナビ">
      <path d={logo.path} />
    </svg>
  );
}
