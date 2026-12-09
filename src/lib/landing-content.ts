import { CATEGORY_LABEL } from "@/lib/constants";
import type { CategoryValue } from "@/lib/categories";

/**
 * Text of the landing pages, in one place: the home page shows a short version of each list and the subpages show it
 * whole, so both read the same wording. Nothing here is fetched; it describes how the site works.
 *
 * What the site is: a place to look up whether a person, shop, page or organisation has ever been the subject of a
 * drama posted publicly on social media. It is not a fraud checker and makes no safety judgement — see LIMITS.
 */

/** How a post gets from a group to the search page. The home page shows all four. */
export const PIPELINE_STEPS = [
  {
    title: "Thu thập",
    text: "Hệ thống đọc các group và page đang theo dõi theo định kỳ, lưu lại bài viết cùng hình ảnh đúng như lúc đăng.",
    chips: ["Chỉ nhóm công khai", "Theo định kỳ"],
  },
  {
    title: "Phân loại",
    text: "Bài trùng nội dung được gộp, bài không liên quan bị đánh dấu. Tên đối tượng được nhắc tới, địa điểm và chủ đề được rút ra từ chính bài viết.",
    chips: ["Gộp bài trùng", "Rút tên và chủ đề"],
  },
  {
    title: "Kiểm duyệt",
    text: "Một người đọc lại và quyết định đăng hay từ chối. Bài không ai xử lý trong 24 giờ sẽ tự bị từ chối.",
    chips: ["Người quyết định", "Tự từ chối sau 24 giờ"],
  },
  {
    title: "Lên trang",
    text: "Bài được đăng nguyên văn, kèm link bài gốc và các bài báo tham khảo nếu có.",
    chips: ["Giữ nguyên văn", "Luôn kèm link gốc"],
  },
] as const;

/** The three steps a visitor takes. Shown on the home page and on /huong-dan. */
export const VISITOR_STEPS = [
  {
    title: "Gõ tên cần tra",
    text: "Tên một người, một shop, một page, một quán hay một tổ chức. Gõ không dấu cũng tìm được; gõ có dấu thì tìm đúng dấu đó.",
    chips: ["Không cần tài khoản", "Miễn phí"],
  },
  {
    title: "Lọc lại cho gọn",
    text: "Chọn chủ đề và khoảng thời gian. Mặc định là 7 ngày qua; chọn “Tất cả” nếu muốn tra lại chuyện cũ.",
    chips: ["Theo chủ đề", "Theo thời gian"],
  },
  {
    title: "Đọc và tự đánh giá",
    text: "Mở bài để xem nguyên văn, hình ảnh và link bài gốc. Đây là lời kể một phía, hãy đọc cả phản hồi của bên bị nêu tên nếu có.",
    chips: ["Xem bài gốc", "Tự đánh giá"],
  },
] as const;

/** What the site does to a post when it comes in, as three numbered rows. */
export const PIPELINE_LAYERS = [
  {
    title: "Đọc bài công khai từ các group đang theo dõi",
    text: "Chỉ lấy bài trong các group và page công khai mà chúng tôi liệt kê ngay trên trang chủ, không đụng tới tin nhắn hay nhóm kín.",
    badge: "Nguồn mở",
  },
  {
    title: "Gộp bài trùng, rút tên và chủ đề",
    text: "Cùng một vụ việc đăng lại ở nhiều nơi được gộp làm một. Tên đối tượng bị nhắc tới, địa điểm và chủ đề lấy từ nội dung bài, không thêm thắt.",
    badge: "Gộp & phân loại",
  },
  {
    title: "Người kiểm duyệt quyết định đăng hay không",
    text: "AI chỉ sắp xếp, không tự đăng. Mỗi bài đều có người đọc trước khi lên trang, và bài bị bỏ quên sẽ tự từ chối.",
    badge: "Có người đọc",
  },
] as const;

/** The limits of the site, said plainly. The same four points as the terms, where a visitor actually reads them. */
export const LIMITS = [
  {
    title: "Đây là lời kể của người đăng, chưa phải kết luận",
    text: "Nội dung là cáo buộc một phía. Chúng tôi không xác minh đúng sai, không kết luận ai tốt ai xấu và không thay cơ quan có thẩm quyền.",
  },
  {
    title: "Bài được giữ nguyên văn",
    text: "Chúng tôi không sửa, không che, không thêm bình luận vào bài của người khác.",
  },
  {
    title: "Có bài không có nghĩa là người đó sai",
    text: "Một vụ việc được kể lại không đồng nghĩa với việc nó đúng. Nhiều chuyện sau đó được đính chính, hòa giải hoặc chứng minh là hiểu lầm.",
  },
  {
    title: "Không có bài cũng không nói lên điều gì",
    text: "Chỉ có nghĩa là chưa ai kể lại trong những group đang theo dõi, không phải là một lời bảo đảm.",
  },
] as const;

/** Tint of a card on the landing pages. */
export type Tint = "rose" | "amber" | "mint" | "lilac";

export const TINT_CLASS: Record<Tint, string> = {
  rose: "bg-tint-rose",
  amber: "bg-tint-amber",
  mint: "bg-tint-mint",
  lilac: "bg-tint-lilac",
};

/**
 * The kinds of drama people look up, each tied to a topic so the card can open the search on it. The quote is a
 * made-up example written for this page, not a real post: it shows the kind of story without naming anyone.
 */
export const SCAM_KINDS: {
  category: CategoryValue;
  heading: string;
  lead: string;
  quote: string;
  signs: string[];
  tint: Tint;
}[] = [
  {
    category: "mua-ban-online",
    heading: "Shop và người bán online",
    lead: "Mua bán, đặt cọc",
    quote: "Đặt cọc giữ hàng rồi page im lặng, nhắn mãi không trả lời, tới khi đăng bài mới thấy phản hồi.",
    signs: ["Tranh chấp đơn hàng", "Hàng khác mô tả", "Im lặng khi bị hỏi"],
    tint: "rose",
  },
  {
    category: "am-thuc",
    heading: "Quán ăn, spa, dịch vụ",
    lead: "Trải nghiệm tệ",
    quote: "Báo giá một đằng, tính tiền một nẻo; nhân viên nói nặng lời với khách rồi lên mạng đôi co.",
    signs: ["Thái độ phục vụ", "Giá khác niêm yết", "Đôi co công khai"],
    tint: "amber",
  },
  {
    category: "cu-dan",
    heading: "Hàng xóm và cư dân",
    lead: "Chung cư, khu phố",
    quote: "Mâu thuẫn chỗ để xe kéo dài, hai bên cùng đăng bài trong group cư dân, mỗi bên một phiên bản.",
    signs: ["Tranh chấp kéo dài", "Nhiều bên cùng kể", "Chưa có kết luận"],
    tint: "mint",
  },
  {
    category: "showbiz",
    heading: "Người có tiếng, KOL",
    lead: "Phát ngôn, ứng xử",
    quote: "Một phát ngôn cũ được đào lại, cộng đồng tranh luận gay gắt, người trong cuộc lên tiếng sau đó.",
    signs: ["Tranh luận nhiều chiều", "Có đính chính sau", "Dễ tam sao thất bản"],
    tint: "lilac",
  },
];

/** Label of a card's topic, for the chip that opens the search. */
export function kindLabel(category: CategoryValue): string {
  return CATEGORY_LABEL[category];
}

/** Questions a first-time visitor asks. The home page shows the first five. */
export const FAQ = [
  {
    q: "Tra cứu có mất phí hay cần đăng ký không?",
    a: "Không. Trang tra cứu mở cho mọi người, không cần tài khoản, không thu phí và không giới hạn số lần tìm.",
  },
  {
    q: "Tìm không ra thì sao?",
    a: "Có thể chưa ai kể lại chuyện gì về đối tượng đó trong các group chúng tôi theo dõi, hoặc bài nằm ngoài khoảng thời gian đang chọn. Thử bớt từ khóa, hoặc đổi khoảng thời gian sang “Tất cả”. Không tìm thấy không phải là một lời bảo đảm.",
  },
  {
    q: "Tôi biết một vụ việc chưa có ở đây?",
    a: "Dùng nút “Đề xuất vụ việc” và dán link bài viết. Tên và email là tùy chọn; người kiểm duyệt sẽ xem link đó rồi quyết định.",
  },
  {
    q: "Bài viết nói về tôi, làm sao để gỡ?",
    a: "Mở bài đó và bấm “Yêu cầu gỡ bài”, cho biết bạn liên quan thế nào và lý do. Mỗi yêu cầu được xem riêng, không có chuyện tự động từ chối.",
  },
  {
    q: "Các bạn có lưu thông tin của tôi khi tra cứu không?",
    a: "Chúng tôi lưu từ khóa tìm kiếm và thời điểm tìm trong 90 ngày để biết mọi người đang quan tâm gì. Không kèm IP, cookie hay danh tính, và không có tài khoản người dùng.",
  },
  {
    q: "Bài viết ở đây lấy từ đâu?",
    a: "Từ các group và page công khai trên mạng xã hội mà chúng tôi theo dõi — danh sách hiện ngay trên trang chủ. Chúng tôi không tự viết bài và không lấy từ nhóm kín hay tin nhắn riêng.",
  },
  {
    q: "Có bài về một người thì người đó có phải đã làm sai không?",
    a: "Không. Một vụ việc được kể lại không đồng nghĩa với việc nó đúng. Chúng tôi không xác minh và không kết luận; bạn nên đọc cả bài gốc, phần bình luận và phản hồi của bên bị nêu tên rồi tự đánh giá.",
  },
  {
    q: "Vì sao có bài biến mất khỏi trang?",
    a: "Bài có thể bị gỡ sau một yêu cầu chính đáng, hoặc bị từ chối trong lúc kiểm duyệt. Bài đã gỡ hay bị từ chối sẽ bị xóa khỏi hệ thống sau 48 giờ.",
  },
] as const;
