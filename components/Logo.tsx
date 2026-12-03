import { BRAND, LOGO_SRC } from "@/lib/config";

/** Shows your logo from /public (path set by LOGO_SRC in lib/config.ts) next to the brand name. */
export default function Logo({ size = 40, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_SRC} alt={`${BRAND} logo`} width={size} height={size} className="rounded-xl object-contain" style={{ width: size, height: size }} />
      {withName && <span className="text-xl font-extrabold tracking-tight text-ink">{BRAND}</span>}
    </span>
  );
}
