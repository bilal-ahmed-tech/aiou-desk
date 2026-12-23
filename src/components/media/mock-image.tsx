import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";

/**
 * A picture slot. While public/images/<file> does not exist it shows a plain framed box that
 * says what the real picture should be. Add the file with the same name and the real picture
 * appears, with the same alt text, after the next build.
 */
export function MockImage({
  file,
  alt,
  width,
  height,
  fill = false,
  sizes,
  className = "",
}: {
  /** Name inside public/images, for example "feature-voucher.png". */
  file: string;
  /** Describes the REAL picture. Read by screen readers, and shown in the placeholder. */
  alt: string;
  width: number;
  height: number;
  /** Stretch to fill the nearest positioned parent (which must have a size). */
  fill?: boolean;
  /** How wide the picture is shown, so the browser fetches the right size. Defaults to half the screen. */
  sizes?: string;
  className?: string;
}) {
  const present = existsSync(path.join(process.cwd(), "public", "images", file));

  if (present) {
    if (fill) {
      return (
        <Image
          src={`/images/${file}`}
          alt={alt}
          fill
          sizes="(min-width: 1280px) 40vw, 50vw"
          className={`object-cover ${className}`}
        />
      );
    }
    return (
      <Image
        src={`/images/${file}`}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes ?? "(min-width: 1024px) 50vw, 100vw"}
        className={`h-auto w-full rounded-lg border border-neutral-200 ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      style={fill ? undefined : { aspectRatio: `${width} / ${height}` }}
      className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-400 bg-neutral-100 p-6 text-center ${fill ? "h-full" : ""} ${className}`}
    >
      <span className="font-mono text-xs text-neutral-600">
        public/images/{file}, {width}×{height}
      </span>
      <span className="max-w-md text-sm text-neutral-700">{alt}</span>
    </div>
  );
}
