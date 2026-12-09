import { SourceImage } from "@/components/ui/source-media";
import type { TrackedGroup } from "@/types/post";

/** Initials from the last two words of the name ("Cư dân Thủ Đức" → "TĐ"), used when the group has no logo. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(-2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

interface GroupLogoProps {
  group: Pick<TrackedGroup, "name" | "logo" | "fallbackLogo">;
  size?: number;
  className?: string;
}

/**
 * Round group avatar: the platform's own picture, our stored copy when its address stops working (as for a post's
 * media); without an image, initials on the main text color background.
 */
export function GroupLogo({ group, size = 56, className = "" }: GroupLogoProps) {
  if (group.logo || group.fallbackLogo) {
    return (
      <SourceImage
        // Without the platform's address, our copy is the only one there is
        src={group.logo ?? group.fallbackLogo}
        fallbackSrc={group.fallbackLogo}
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
      className={`grid shrink-0 place-items-center rounded-full bg-ink font-bold text-white ${className}`}
    >
      {initials(group.name)}
    </span>
  );
}
