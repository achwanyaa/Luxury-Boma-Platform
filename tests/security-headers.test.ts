import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { TOUR_HOSTS } from "../src/lib/console/media-rules";
import { contentSecurityPolicy, securityHeaders } from "../src/lib/security-headers";

const supabaseUrl = "https://example.supabase.co";

function directive(policy: string, name: string): string[] {
  const found = policy.split("; ").find((d) => d.startsWith(`${name} `));
  return found ? found.split(" ").slice(1) : [];
}

describe("security headers", () => {
  const live = contentSecurityPolicy({ supabaseUrl, dev: false });

  it("lets nobody put our pages in a frame", () => {
    expect(directive(live, "frame-ancestors")).toEqual(["'none'"]);
    const headers = securityHeaders({ supabaseUrl, dev: false });
    expect(headers).toContainEqual({ key: "X-Frame-Options", value: "DENY" });
    expect(headers).toContainEqual({ key: "X-Content-Type-Options", value: "nosniff" });
  });

  it("runs scripts from our own address only, with no eval on the live site", () => {
    expect(directive(live, "script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(live).not.toContain("ws:");
    expect(contentSecurityPolicy({ supabaseUrl, dev: true })).toContain("'unsafe-eval'");
  });

  it("allows what the pages use: storage, map tiles, and every host a tour link may have", () => {
    for (const name of ["img-src", "media-src", "connect-src"]) expect(directive(live, name)).toContain(supabaseUrl);
    expect(directive(live, "img-src")).toEqual(expect.arrayContaining(["data:", "https://tile.openstreetmap.org"]));
    expect(directive(live, "frame-src")).toEqual(TOUR_HOSTS.map((h) => `https://${h}`));
  });

  it("covers every path", async () => {
    const rules = await nextConfig.headers!();
    expect(rules.map((r) => r.source)).toEqual(["/:path*"]);
    expect(rules[0].headers.map((h) => h.key)).toContain("Content-Security-Policy");
  });
});
