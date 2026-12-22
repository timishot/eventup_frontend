import Image from "next/image";
import { photos, type Photo } from "@/lib/photos";

/** A photo that fills whatever it is in. Give it words only where the words aren't already next to it. */
export function Shot({ photo, sizes, first, alt = "" }: { photo: Photo; sizes: string; first?: boolean; alt?: string }) {
  return <Image src={`/photos/${photo}.webp`} alt={alt} fill sizes={sizes} preload={first} quality={75} style={{ objectFit: "cover", objectPosition: photos[photo].at }} />;
}
