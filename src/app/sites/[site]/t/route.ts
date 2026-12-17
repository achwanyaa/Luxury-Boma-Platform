import { NextResponse, type NextRequest } from "next/server";
import { deviceFrom, isBot, readPayload, slugFromPath, sourceFrom } from "@/lib/portal/analytics-model";
import { getSite } from "@/lib/sites";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/env";

// The portal's own visit counter (POST /t, sent by Tracker.tsx). Stores the
// page, listing, kind of tap, where the visit came from, country, device and
// time on page. Never the IP address, the browser string or anything else
// that identifies a person. Written with the secret key, as browsers have no
// rights on page_views.

const done = () => new NextResponse(null, { status: 204 });

export async function POST(request: NextRequest, { params }: RouteContext<"/sites/[site]/t">) {
  const site = getSite((await params).site);
  const ua = request.headers.get("user-agent") ?? "";
  if (!site || !supabaseConfigured || !process.env.SUPABASE_SECRET_KEY) return done();
  if (isBot(ua) || request.headers.get("sec-fetch-site") === "cross-site") return done();
  if (Number(request.headers.get("content-length") ?? 0) > 2000) return done();

  let body: unknown;
  try {
    body = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return done();
  }
  const payload = readPayload(body);
  if (!payload) return done();

  const admin = createAdminClient();
  const { data: client } = await admin.from("clients").select("id").eq("slug", site.slug).maybeSingle();
  if (!client) return done();

  // Time on page arrives when the visitor leaves: it completes the view row.
  if (payload.seconds !== null && payload.viewKey) {
    await admin
      .from("page_views")
      .update({ seconds: payload.seconds })
      .eq("client_id", client.id)
      .eq("view_key", payload.viewKey)
      .is("seconds", null)
      .gte("created_at", new Date(Date.now() - 2 * 3600 * 1000).toISOString());
    return done();
  }

  const slug = slugFromPath(payload.path);
  const property = slug
    ? (await admin.from("properties").select("id").eq("client_id", client.id).eq("slug", slug).maybeSingle()).data
    : null;
  const country = request.headers.get("x-vercel-ip-country");

  await admin.from("page_views").insert({
    client_id: client.id,
    property_id: property?.id ?? null,
    kind: payload.kind,
    path: payload.path,
    source: sourceFrom(payload.referrerHost, payload.utmSource, request.nextUrl.host),
    referrer_host: payload.referrerHost,
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    device: deviceFrom(ua),
    visit_key: payload.visitKey,
    view_key: payload.kind === "view" ? payload.viewKey : null,
  });
  return done();
}
