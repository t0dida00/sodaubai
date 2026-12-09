import type { VerifiedLink } from "@/types/post";

/**
 * Verified news links by post id (mock data). Outlet names and URLs are fake (example.com)
 * and don't point to real news outlets. A post not listed = no verified links yet.
 */
export const VERIFIED_LINKS: Record<string, VerifiedLink[]> = {
  p1: [
    {
      title: "Cảnh giác chiêu nhận cọc rồi chặn liên lạc khi mua hàng online",
      publisher: "Báo mẫu Tin Nhanh",
      url: "https://example.com/bao-mau-tin-nhanh/nhan-coc-chan-lien-lac",
      publishedAt: "2026-12-06T23:10:00+07:00",
    },
    {
      title: "Hàng chục người tố cùng một shop online nhận tiền cọc không giao hàng",
      publisher: "Tạp chí mẫu Pháp Luật",
      url: "https://example.com/tap-chi-mau-phap-luat/shop-online-nhan-coc",
      publishedAt: "2026-12-07T08:30:00+07:00",
    },
  ],
  p2: [
    {
      title: "Nhà trường lên tiếng về clip học sinh xô xát trước cổng trường",
      publisher: "Báo mẫu Giáo Dục",
      url: "https://example.com/bao-mau-giao-duc/clip-xo-xat-truoc-cong-truong",
      publishedAt: "2026-12-06T21:00:00+07:00",
    },
  ],
  p12: [
    {
      title: "Trung tâm ngoại ngữ đóng cửa đột ngột, phụ huynh chưa được hoàn học phí",
      publisher: "Báo mẫu Tin Nhanh",
      url: "https://example.com/bao-mau-tin-nhanh/trung-tam-ngoai-ngu-dong-cua",
      publishedAt: "2026-12-06T22:15:00+07:00",
    },
    {
      title: "Phòng giáo dục vào cuộc vụ trung tâm ngoại ngữ ngừng hoạt động",
      publisher: "Báo mẫu Giáo Dục",
      url: "https://example.com/bao-mau-giao-duc/phong-giao-duc-vao-cuoc",
      publishedAt: "2026-12-07T09:00:00+07:00",
    },
    {
      title: "Làm gì khi trung tâm học thêm ôm học phí? Luật sư hướng dẫn",
      publisher: "Tạp chí mẫu Pháp Luật",
      url: "https://example.com/tap-chi-mau-phap-luat/trung-tam-om-hoc-phi",
      publishedAt: "2026-12-07T10:20:00+07:00",
    },
  ],
  p18: [
    {
      title: "Truy tìm tài xế xe tải chạy ngược chiều trên quốc lộ",
      publisher: "Đài mẫu Truyền Hình",
      url: "https://example.com/dai-mau-truyen-hinh/xe-tai-nguoc-chieu",
      publishedAt: "2026-12-06T17:40:00+07:00",
    },
  ],
  p21: [
    {
      title: "Cảnh báo lừa đảo tuyển cộng tác viên online yêu cầu nạp tiền",
      publisher: "Báo mẫu Tin Nhanh",
      url: "https://example.com/bao-mau-tin-nhanh/lua-dao-tuyen-ctv",
      publishedAt: "2026-12-06T11:05:00+07:00",
    },
  ],
  p30: [
    {
      title: "Ví điện tử cảnh báo tin nhắn mạo danh yêu cầu cập nhật tài khoản",
      publisher: "Tạp chí mẫu Công Nghệ",
      url: "https://example.com/tap-chi-mau-cong-nghe/vi-dien-tu-mao-danh",
      publishedAt: "2026-11-30T09:00:00+07:00",
    },
  ],
};
