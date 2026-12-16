import "server-only";
import { headers } from "next/headers";

/** The site's own address, for links in emails and set-password links (works on every host the console runs on). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "realogic-mu.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
