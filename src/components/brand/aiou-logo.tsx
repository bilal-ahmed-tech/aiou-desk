import Image from "next/image";

/**
 * The AIOU logo. The file lives at public/brand/aiou-logo.svg. To use the real logo, replace
 * that file (keep the name, or change LOGO_SRC below). Nothing else needs to change.
 */
export const LOGO_SRC = "/brand/aiou-logo.svg";

export function AiouLogo({ height = 40, className }: { height?: number; className?: string }) {
  return (
    <Image
      src={LOGO_SRC}
      alt="Allama Iqbal Open University"
      width={Math.round(height * 3)}
      height={height}
      unoptimized
      priority
      className={className}
      style={{ height, width: "auto" }}
    />
  );
}
