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
  group: Pick<TrackedGroup, "name" | "logo">;
  size?: number;
  className?: string;
}

/** Round group avatar; without an image, draws initials on the main text color background. */
export function GroupLogo({ group, size = 56, className = "" }: GroupLogoProps) {
  if (group.logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small fixed-size logo
      <img src={group.logo} alt="" width={size} height={size} className={`shrink-0 rounded-full ${className}`} />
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
