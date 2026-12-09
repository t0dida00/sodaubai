import type { MediaItem, Post, PostDetail } from "@/types/post";
import { EXTRA_DETAILS } from "./extra";

/** `author` may be left out: the mock API then answers "" (not known), like a post crawled without one. */
export type DetailExtra = Omit<PostDetail, keyof Post | "verifiedLinks" | "author"> & { author?: string };

/** Dimensions of the sample images in public/mock (landscape, portrait, square). */
const IMAGE_SIZES: [number, number][] = [
  [1200, 800],
  [800, 1100],
  [1200, 900],
  [1000, 1000],
  [1200, 750],
  [900, 1200],
  [1200, 800],
];

/** n sample images, starting at image number `from` in the sample image pool. */
const img = (n: number, from = 1): MediaItem[] =>
  Array.from({ length: n }, (_, i) => {
    const k = ((from - 1 + i) % IMAGE_SIZES.length) + 1;
    const [width, height] = IMAGE_SIZES[k - 1];
    return {
      id: `img${i + 1}`,
      type: "image",
      src: `/mock/image-${k}.svg`,
      width,
      height,
    };
  });

const VIDEO: MediaItem = {
  id: "vid1",
  type: "video",
  src: "/mock/video-1.webm",
  poster: "/mock/video-1-poster.svg",
  width: 640,
  height: 360,
};

/** Detail data for each post (mock data, not real posts). */
export const DETAILS: Record<string, DetailExtra> = {
  p1: {
    content:
      "Mọi người cẩn thận với Shop mẫu A nhé. Mình đặt cọc 500k mua áo khoác từ hôm 28/11, hẹn 3 ngày giao mà đến giờ chưa thấy hàng.\nNhắn tin thì shop bảo đang nhập hàng, hôm qua thì chặn luôn. Ai từng mua ở đây chưa ạ?",
    media: img(3),
    aiSummary: {
      text: "Nhiều khách cùng phản ánh việc đặt cọc nhưng không nhận hàng; shop đã chặn liên lạc.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T22:00:00+07:00",
      lastUpdatedAt: "2026-12-06T23:00:00+07:00",
      externalId: "fb_7712093",
      originalExists: true,
    },
  },
  p2: {
    author: "Trang mẫu B",
    content:
      "Chiều nay tan học có vụ xô xát ngay trước cổng trường, clip đang lan khắp các group.\nPhụ huynh trong lớp đang tranh cãi vì nhà trường mới chỉ nhắc nhở, chưa có thông báo xử lý chính thức.",
    media: [VIDEO, ...img(1, 3)],
    aiSummary: {
      text: "Clip xô xát học sinh trước cổng trường; phụ huynh chưa đồng thuận với cách xử lý của nhà trường.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T19:30:00+07:00",
      lastUpdatedAt: "2026-12-06T22:00:00+07:00",
      externalId: "fb_7711842",
      originalExists: true,
    },
  },
  p3: {
    content:
      "Ăn 4 người ở Quán mẫu B hết gần 2 triệu, trong khi menu ghi giá khác hẳn. Hỏi thì nhân viên bảo giá theo thời giá.\nMình gọi 2 phần hải sản, 1 nồi lẩu và nước, theo menu cộng lại chỉ khoảng 1,2 triệu. Lúc thanh toán không có hóa đơn chi tiết, xin thì nhân viên viết tay vài dòng. Mình không muốn làm lớn chuyện, chỉ mong quán niêm yết giá rõ ràng để khách khác không gặp tình huống giống mình.\nCập nhật: quán đã đăng bài đính chính kèm hóa đơn, nói nhầm do khách gọi thêm món ngoài menu.",
    media: img(2, 2),
    aiSummary: {
      text: "Khách phản ánh giá cao hơn menu; quán đã đính chính kèm hóa đơn chi tiết.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T17:30:00+07:00",
      lastUpdatedAt: "2026-12-06T21:00:00+07:00",
      externalId: "fb_7711520",
      originalExists: true,
    },
  },
  p4: {
    content:
      "Đặt Homestay mẫu C 2 đêm, đến nơi phòng nhỏ hơn hẳn ảnh, view bị che. Mình phản ánh thì chủ homestay xin lỗi và hứa hoàn 30%.",
    media: img(4, 3),
    aiSummary: {
      text: "Phòng thực tế không giống ảnh quảng cáo; homestay đã đề nghị hoàn tiền một phần.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T15:00:00+07:00",
      lastUpdatedAt: "2026-12-06T20:00:00+07:00",
      externalId: "fb_7710977",
      originalExists: true,
    },
  },
  p5: {
    content:
      "Tối nào cũng có xe đậu chắn lối đi chung tầng hầm, xe máy không ra được. Đề nghị ban quản lý có biện pháp.",
    media: img(1, 2),
    aiSummary: {
      text: "Cư dân phản ánh việc đậu xe chiếm lối đi chung, đề nghị ban quản lý xử lý.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T10:30:00+07:00",
      lastUpdatedAt: "2026-12-06T18:00:00+07:00",
      externalId: "fb_7710315",
      originalExists: true,
    },
  },
  p6: {
    content:
      "Mua vé concert qua Page mẫu D, đến cổng soát vé mới biết vé giả. Page đã đăng bài phản hồi, hướng dẫn gửi thông tin để được hoàn tiền.",
    media: img(2, 6),
    aiSummary: {
      text: "Khách mua phải vé concert giả; page đã phản hồi và hướng dẫn quy trình hoàn tiền.",
    },
    archive: {
      firstCrawledAt: "2026-12-06T09:00:00+07:00",
      lastUpdatedAt: "2026-12-06T16:00:00+07:00",
      externalId: "fb_7709880",
      originalExists: false,
    },
  },
  p7: {
    content:
      "Mua kem dưỡng ở Shop mẫu E, dùng 2 hôm bị kích ứng. Hộp không có tem nhập khẩu, hỏi shop thì không trả lời.",
    media: img(6),
    aiSummary: {
      text: "Nhiều người nghi ngờ mỹ phẩm không rõ nguồn gốc; shop chưa phản hồi.",
    },
    archive: {
      firstCrawledAt: "2026-12-04T21:00:00+07:00",
      lastUpdatedAt: "2026-12-05T09:00:00+07:00",
      externalId: "fb_7702114",
      originalExists: true,
    },
  },
  p8: {
    content:
      "Công trình bên cạnh thi công đến 1–2 giờ sáng, cả tòa không ngủ được. Ban quản lý đã gửi thông báo yêu cầu dừng thi công sau 22h.",
    media: [],
    aiSummary: {
      text: "Cư dân phản ánh tiếng ồn thi công ban đêm; ban quản lý đã ra thông báo.",
    },
    archive: {
      firstCrawledAt: "2026-11-25T10:00:00+07:00",
      lastUpdatedAt: "2026-11-26T08:00:00+07:00",
      externalId: "fb_7655021",
      originalExists: true,
    },
  },
  ...EXTRA_DETAILS,
};
