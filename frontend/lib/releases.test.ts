import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { RELEASES, releaseMonthLabel } from "./releases";

describe("releases", () => {
  it("新しい順に並んでいる", () => {
    const months = RELEASES.map((release) => release.month);
    expect(months.every((month) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month))).toBe(true);
    expect(months).toEqual([...months].sort().reverse());
  });

  it("リンク先のページがある", () => {
    for (const { href } of RELEASES) {
      expect(existsSync(join(__dirname, "..", "app", href, "page.tsx")), href).toBe(true);
    }
  });

  it("月を日本語で書く", () => {
    expect(releaseMonthLabel("2026-07")).toBe("2026年7月");
  });
});
