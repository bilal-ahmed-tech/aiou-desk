import Image from "next/image";

/**
 * The Allama Iqbal Open University logo, used at the top of printed papers (voucher, receipt,
 * statement). The file is public/brand/aiou-logo.png, transparent and 480 px wide.
 */
export const LOGO_SRC = "/brand/aiou-logo.png";
const RATIO = 480 / 393;

export function AiouLogo({ height = 40, className }: { height?: number; className?: string }) {
  return (
    <Image
      src={LOGO_SRC}
      alt="Allama Iqbal Open University"
      width={Math.round(height * RATIO)}
      height={height}
      unoptimized
      priority
      className={className}
      style={{ height, width: "auto" }}
    />
  );
}
