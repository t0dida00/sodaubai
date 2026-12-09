import type { TrackedGroup } from "@/types/post";

/**
 * Followed groups (mock data). `name` must match the posts' `source.group` to count posts.
 * `url` is a fake address (example.com); replace with the real group link when real data is available.
 */
export const GROUPS: Omit<TrackedGroup, "postCount">[] = [
  {
    id: "review-sai-gon",
    url: "https://example.com/groups/review-sai-gon",
    name: "Review Sài Gòn",
    logo: "/mock/groups/review-sai-gon.svg",
    members: 1_240_000,
  },
  {
    id: "hong-bien-ha-noi",
    url: "https://example.com/groups/hong-bien-ha-noi",
    name: "Hóng biến Hà Nội",
    logo: "/mock/groups/hong-bien-ha-noi.svg",
    members: 865_000,
  },
  {
    id: "review-da-nang",
    url: "https://example.com/groups/review-da-nang",
    name: "Review Đà Nẵng",
    logo: "/mock/groups/review-da-nang.svg",
    members: 412_000,
  },
  {
    id: "hoi-me-da-lat",
    url: "https://example.com/groups/hoi-me-da-lat",
    name: "Hội mê Đà Lạt",
    logo: "/mock/groups/hoi-me-da-lat.svg",
    members: 298_000,
  },
  // No logo: UI draws initials
  {
    id: "cu-dan-thu-duc",
    url: "https://example.com/groups/cu-dan-thu-duc",
    name: "Cư dân Thủ Đức",
    logo: null,
    members: 156_000,
  },
];
