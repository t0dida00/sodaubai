/**
 * Topics for filtering posts. Order is display order: the first topics (most popular)
 * are always shown, the rest sit behind the "Thêm chủ đề" button.
 */
export const CATEGORY_LIST = [
  { value: "au-da", label: "Ẩu đả" },
  { value: "lua-dao", label: "Lừa đảo" },
  { value: "tranh-cai", label: "Tranh cãi" },
  { value: "hoc-duong", label: "Học đường" },
  { value: "cu-dan", label: "Cư dân" },
  { value: "mua-ban-online", label: "Mua bán online" },
  { value: "am-thuc", label: "Ẩm thực" },
  { value: "du-lich", label: "Du lịch" },
  { value: "luu-tru", label: "Lưu trú" },
  { value: "su-kien", label: "Sự kiện" },
  { value: "my-pham", label: "Mỹ phẩm" },
  { value: "giao-thong", label: "Giao thông" },
  { value: "bat-dong-san", label: "Bất động sản" },
  { value: "y-te", label: "Y tế" },
  { value: "viec-lam", label: "Việc làm" },
  { value: "tai-chinh", label: "Tài chính" },
  { value: "cong-nghe", label: "Công nghệ" },
  { value: "thu-cung", label: "Thú cưng" },
  { value: "tieng-on", label: "Tiếng ồn" },
  { value: "moi-truong", label: "Môi trường" },
  { value: "giao-hang", label: "Giao hàng" },
  { value: "thoi-trang", label: "Thời trang" },
  { value: "showbiz", label: "Showbiz" },
  { value: "the-thao", label: "Thể thao" },
  { value: "gia-dinh", label: "Gia đình" },
] as const;

export type CategoryValue = (typeof CATEGORY_LIST)[number]["value"];

/** Number of topics always shown when collapsed (excluding "Tất cả"). */
export const PINNED_CATEGORIES = 7;
