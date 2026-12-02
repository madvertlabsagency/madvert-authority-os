import { PLATFORM, platformLabel } from "@/lib/platforms";

export function PlatformBadge({ platform }: { platform: string }) {
  const c = PLATFORM[platform]?.color ?? "#94A3B8";
  return (
    <span className="chip border-line-strong bg-elev text-fg">
      <span className="h-2 w-2 rounded-full" style={{ background: c }} />
      {platformLabel(platform)}
    </span>
  );
}
