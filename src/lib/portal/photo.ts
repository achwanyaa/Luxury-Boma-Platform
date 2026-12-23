// Which photos can be served as resized copies. Files in our own public media
// bucket can; anything else (an older link, a drawn sample) is shown as it is.

const BUCKET_PATH = "/storage/v1/object/public/property-media/";

export function canResize(url: string, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): boolean {
  return !!supabaseUrl && url.startsWith(`${supabaseUrl.replace(/\/$/, "")}${BUCKET_PATH}`);
}

/** The address of a resized copy. `width` must be one of the widths in next.config.ts. */
export function optimisedPhotoUrl(url: string, width: 640 | 1200, supabaseUrl?: string): string | null {
  return canResize(url, supabaseUrl) ? `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75` : null;
}
