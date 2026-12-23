import { TOUR_HOSTS } from "./console/media-rules";

// Headers sent with every response (wired up in next.config.ts). They tell the
// browser what a page may load and who may show it inside a frame.
//
// Anything new that a page loads from another address (a script, a map, an
// embed, an upload target) must be added here, or the browser blocks it.
//
// Scripts keep 'unsafe-inline': Next.js puts its page data in inline scripts,
// and the stricter form (a nonce) needs every page rendered afresh for each
// visit, which would end the portal's caching.

const MAP_TILES = "https://tile.openstreetmap.org";
// Vercel Web Analytics is served from our own address in production; only
// development fetches its debug script from here.
const ANALYTICS_DEBUG = "https://va.vercel-scripts.com";

export function contentSecurityPolicy({ supabaseUrl, dev }: { supabaseUrl?: string; dev: boolean }): string {
  const storage = supabaseUrl ? [new URL(supabaseUrl).origin] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React needs eval in development only.
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'", ANALYTICS_DEBUG] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    // data: and blob: cover the two-factor QR code and image placeholders.
    "img-src": ["'self'", "data:", "blob:", ...storage, MAP_TILES],
    "media-src": ["'self'", ...storage],
    "font-src": ["'self'", "data:"],
    // Console uploads go straight from the browser to Supabase Storage.
    "connect-src": ["'self'", ...storage, ...(dev ? ["ws:"] : [])],
    "frame-src": TOUR_HOSTS.map((host) => `https://${host}`),
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    // Nobody may show our pages in a frame (protects console buttons from clickjacking).
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

export function securityHeaders(options: { supabaseUrl?: string; dev: boolean }): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    // The older form of frame-ancestors, for browsers that don't read it.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Other sites learn our address, never the page. OpenStreetMap needs at least that.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // The motion sensors and full screen stay available: the 3D tour uses them.
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ];
}
