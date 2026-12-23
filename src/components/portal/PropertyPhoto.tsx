import type { PortalProperty } from "@/lib/portal/listing-model";
import { photoAlt } from "@/lib/portal/seo";
import { StoragePhoto } from "./StoragePhoto";

// The property's main photo, or the CAD hatch with its reference when no photo
// has been taken yet.
export function PropertyPhoto({
  property,
  index = 0,
  className = "",
  tone = "light",
  sizes = "(min-width: 1024px) 600px, 100vw",
}: {
  property: Pick<PortalProperty, "name" | "reference" | "photos">;
  index?: number;
  className?: string;
  /** "night" draws the placeholder for the dark portal ground. */
  tone?: "light" | "night";
  /** How wide the photo is shown, so the right copy is loaded. */
  sizes?: string;
}) {
  const photo = property.photos[index];
  if (photo) {
    return (
      <StoragePhoto
        src={photo.url}
        alt={photoAlt(property.name, photo.caption, index + 1)}
        sizes={sizes}
        className={`w-full object-cover ${className}`}
      />
    );
  }

  if (tone === "night") {
    return (
      <div className={`photo-night flex w-full items-end justify-between p-3 ${className}`} aria-hidden="true">
        <span className="font-mono text-[11px] text-night-muted">{property.reference}</span>
        <span className="text-[11px] font-semibold tracking-[0.6px] text-night-muted uppercase">Photos to follow</span>
      </div>
    );
  }

  return (
    <div className={`hatch flex w-full items-end justify-between p-3 ${className}`} aria-hidden="true">
      <span className="rounded-chip bg-white/85 px-2 py-0.5 font-mono text-[11px] text-muted">{property.reference}</span>
      <span className="text-[11px] font-semibold tracking-[0.6px] text-muted uppercase">Photos to follow</span>
    </div>
  );
}
