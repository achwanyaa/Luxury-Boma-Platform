import Image from "next/image";
import { canResize } from "@/lib/portal/photo";

// A property photo at the size the screen needs. Photos are uploaded at full
// size (often over 1 MB); resized copies keep pages quick on mobile data and
// inside the storage plan's download allowance. CSS decides the shape.
export function StoragePhoto({
  src,
  alt,
  sizes,
  className,
  first = false,
}: {
  src: string;
  alt: string;
  /** How wide the photo is shown, as in an img's sizes attribute. */
  sizes: string;
  className?: string;
  /** The page's main picture: loaded at once, ahead of the rest. */
  first?: boolean;
}) {
  const loading = first ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
  if (!canResize(src)) {
    // eslint-disable-next-line @next/next/no-img-element -- not in our bucket, so it cannot be resized
    return <img src={src} alt={alt} className={className} {...loading} />;
  }
  return <Image src={src} alt={alt} width={1200} height={800} sizes={sizes} className={className} {...loading} />;
}
