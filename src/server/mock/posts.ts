import type { Post } from "@/types/post";
import { EXTRA_POSTS } from "./extra";

export const LAST_UPDATED = "2026-12-06T22:00:00+07:00";

const RAW_POSTS: Omit<Post, "publishedAt">[] = [
  {
    id: "p1",
    postedAt: "2026-12-06T21:40:00+07:00",
    subject: { name: "Shop mẫu A", kind: "Shop online" },
    location: "Quận 7, TP.HCM",
    summary: "Shop bị tố nhận cọc rồi chặn liên lạc; hơn 30 người vào bình luận kể lại trường hợp tương tự.",
    tags: ["Lừa đảo", "Mua bán online"],
    categories: ["lua-dao", "mua-ban-online"],
    status: "verified",
    source: { group: "Review Sài Gòn", url: "#" },
  },
  {
    id: "p2",
    postedAt: "2026-12-06T19:15:00+07:00",
    subject: null,
    location: "Cầu Giấy, Hà Nội",
    summary: "Clip xô xát trước cổng trường lan truyền; phụ huynh tranh cãi về cách nhà trường xử lý.",
    tags: ["Ẩu đả", "Học đường"],
    categories: ["au-da", "hoc-duong"],
    status: "unverified",
    source: { group: "Hóng biến Hà Nội", url: "#" },
  },
  {
    id: "p3",
    postedAt: "2026-12-06T17:02:00+07:00",
    subject: { name: "Quán mẫu B", kind: "Quán ăn" },
    location: "Hải Châu, Đà Nẵng",
    summary: "Khách tố quán tính giá cao bất thường; quán đăng bài đính chính kèm hóa đơn.",
    tags: ["Tranh cãi", "Ẩm thực"],
    categories: ["tranh-cai", "am-thuc"],
    status: "responded",
    source: { group: "Review Đà Nẵng", url: "#" },
  },
  {
    id: "p4",
    postedAt: "2026-12-06T14:30:00+07:00",
    subject: { name: "Homestay mẫu C", kind: "Lưu trú" },
    location: "Đà Lạt, Lâm Đồng",
    summary: "Khách phản ánh phòng không giống ảnh quảng cáo; homestay hứa hoàn tiền một phần.",
    tags: ["Tranh cãi", "Du lịch"],
    categories: ["tranh-cai", "du-lich", "luu-tru"],
    status: "responded",
    source: { group: "Hội mê Đà Lạt", url: "#" },
  },
  {
    id: "p5",
    postedAt: "2026-12-06T10:05:00+07:00",
    subject: null,
    location: "Thủ Đức, TP.HCM",
    summary: "Tranh cãi trong group cư dân về việc đậu xe chiếm lối đi chung.",
    tags: ["Cư dân", "Tranh cãi"],
    categories: ["cu-dan", "tranh-cai", "giao-thong"],
    status: "unverified",
    source: { group: "Cư dân Thủ Đức", url: "#" },
  },
  {
    id: "p6",
    postedAt: "2026-12-06T08:20:00+07:00",
    subject: { name: "Page mẫu D", kind: "Page bán vé" },
    location: "Toàn quốc",
    summary: "Page bán vé concert bị tố giao vé giả; page đăng bài phản hồi và hướng dẫn hoàn tiền.",
    tags: ["Lừa đảo", "Sự kiện"],
    categories: ["lua-dao", "su-kien"],
    status: "responded",
    source: { group: "Hóng biến Hà Nội", url: "#" },
  },
  {
    id: "p7",
    postedAt: "2026-12-04T20:10:00+07:00",
    subject: { name: "Shop mẫu E", kind: "Shop mỹ phẩm" },
    location: "Hoàn Kiếm, Hà Nội",
    summary: "Nhiều người phản ánh mỹ phẩm không rõ nguồn gốc; shop chưa lên tiếng.",
    tags: ["Lừa đảo", "Mỹ phẩm"],
    categories: ["lua-dao", "my-pham"],
    status: "unverified",
    source: { group: "Review Sài Gòn", url: "#" },
  },
  {
    id: "p8",
    postedAt: "2026-11-25T09:45:00+07:00",
    subject: null,
    location: "Bình Thạnh, TP.HCM",
    summary: "Cư dân chung cư phản ánh tiếng ồn công trình ban đêm; ban quản lý đã có thông báo.",
    tags: ["Cư dân"],
    categories: ["cu-dan", "tieng-on"],
    status: "responded",
    source: { group: "Cư dân Thủ Đức", url: "#" },
  },
  ...EXTRA_POSTS,
];

/**
 * The posts the mock answers with. publishedAt is when an editor published the post here, which is what the public
 * list sorts and filters by; the mock has no separate review step, so it is the same moment as postedAt.
 */
export const POSTS: Post[] = RAW_POSTS.map((p) => ({ ...p, publishedAt: p.postedAt }));
