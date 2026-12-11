import type { MediaItem, Post, PostDetail, VerifyStatus } from "@/types/post";

/**
 * 30 additional mock posts (p9–p38) for testing pagination. All shop/page names are fake ("mẫu X");
 * no personal names.
 */

type Row = {
  id: string;
  at: string; // Vietnam time, format "2026-12-06T20:55"
  subject: [name: string, kind: string] | null;
  location: string;
  summary: string;
  tags: string[];
  categories: Post["categories"];
  group: string;
  content: string;
  ai: string;
  images: number;
  status?: VerifyStatus;
  removed?: boolean;
};

const ROWS: Row[] = [
  // ── Today (06/12) ──
  {
    id: "p9",
    at: "2026-12-06T21:55",
    subject: ["Shop mẫu F", "Shop điện thoại"],
    location: "Quận 10, TP.HCM",
    summary: "Khách tố shop bán điện thoại đã qua sửa chữa nhưng quảng cáo là máy mới nguyên hộp.",
    tags: ["Lừa đảo", "Công nghệ"],
    categories: ["lua-dao", "cong-nghe"],
    group: "Review Sài Gòn",
    content:
      "Mua máy ở Shop mẫu F với giá máy mới, mang đi kiểm tra thì máy đã thay màn hình và pin. Shop bảo do lỗi nhập hàng nhưng không chịu đổi.",
    ai: "Khách phản ánh điện thoại đã qua sửa chữa được bán như máy mới; shop từ chối đổi trả.",
    images: 2,
  },
  {
    id: "p10",
    at: "2026-12-06T21:20",
    subject: null,
    location: "Đống Đa, Hà Nội",
    summary: "Hai nhóm thanh niên xô xát ở quán nước; người dân quay clip đăng lên group.",
    tags: ["Ẩu đả"],
    categories: ["au-da"],
    group: "Hóng biến Hà Nội",
    content:
      "Tối nay ở quán nước gần ngã tư có hai nhóm to tiếng rồi xô xát, rất may không ai bị thương nặng. Công an phường đã đến lập biên bản.",
    ai: "Xô xát giữa hai nhóm tại quán nước; công an phường đã có mặt xử lý.",
    images: 1,
    status: "verified",
  },
  {
    id: "p11",
    at: "2026-12-06T20:45",
    subject: ["Nhà hàng mẫu G", "Nhà hàng"],
    location: "Sơn Trà, Đà Nẵng",
    summary: "Khách phản ánh nhà hàng hải sản cân thiếu; nhà hàng mời khách quay lại cân đối chứng.",
    tags: ["Tranh cãi", "Ẩm thực"],
    categories: ["tranh-cai", "am-thuc"],
    group: "Review Đà Nẵng",
    content:
      "Gọi 1kg ghẹ nhưng cân lại ở nhà chỉ được khoảng 750g. Nhà hàng trả lời bình luận, mời khách quay lại cân trước mặt nhân viên.",
    ai: "Nghi vấn cân thiếu hải sản; nhà hàng đề nghị cân đối chứng công khai.",
    images: 3,
    status: "responded",
  },
  {
    id: "p12",
    at: "2026-12-06T20:10",
    subject: ["Trung tâm mẫu H", "Trung tâm ngoại ngữ"],
    location: "Cầu Giấy, Hà Nội",
    summary: "Phụ huynh tố trung tâm ngoại ngữ đóng cửa đột ngột, chưa hoàn học phí.",
    tags: ["Lừa đảo", "Học đường"],
    categories: ["lua-dao", "hoc-duong", "tai-chinh"],
    group: "Hóng biến Hà Nội",
    content:
      "Đóng học phí cả năm cho con ở Trung tâm mẫu H, tuần này đến thì cửa khóa, số điện thoại không liên lạc được. Nhiều phụ huynh đang lập nhóm để gửi đơn.",
    ai: "Trung tâm ngoại ngữ ngừng hoạt động đột ngột; nhiều phụ huynh chưa được hoàn học phí.",
    images: 2,
  },
  {
    id: "p13",
    at: "2026-12-06T19:40",
    subject: null,
    location: "Gò Vấp, TP.HCM",
    summary: "Cư dân hẻm phản ánh rác tồn đọng nhiều ngày, mùi hôi ảnh hưởng sinh hoạt.",
    tags: ["Cư dân", "Môi trường"],
    categories: ["cu-dan", "moi-truong"],
    group: "Cư dân Thủ Đức",
    content: "Điểm tập kết rác đầu hẻm 3 ngày chưa được thu gom, trời nắng bốc mùi cả khu. Mong phường kiểm tra giúp.",
    ai: "Rác tồn đọng nhiều ngày tại điểm tập kết; cư dân đề nghị địa phương xử lý.",
    images: 1,
  },
  {
    id: "p14",
    at: "2026-12-06T18:30",
    subject: ["Ứng dụng mẫu I", "Ứng dụng giao hàng"],
    location: "Toàn quốc",
    summary: "Người dùng phản ánh ứng dụng giao hàng trừ tiền hai lần; ứng dụng xác nhận lỗi hệ thống.",
    tags: ["Giao hàng", "Tài chính"],
    categories: ["giao-hang", "tai-chinh", "cong-nghe"],
    group: "Review Sài Gòn",
    content:
      "Đặt đồ ăn trưa nay bị trừ tiền hai lần trong tài khoản. Lên group thấy nhiều người bị giống vậy. Tổng đài báo sẽ hoàn trong 3–5 ngày.",
    ai: "Lỗi thanh toán trùng trên ứng dụng giao hàng; đơn vị đã xác nhận và cam kết hoàn tiền.",
    images: 2,
    status: "responded",
  },
  {
    id: "p15",
    at: "2026-12-06T17:45",
    subject: ["Spa mẫu K", "Spa"],
    location: "Quận 3, TP.HCM",
    summary: "Khách tố spa ép mua liệu trình sau buổi trải nghiệm miễn phí.",
    tags: ["Tranh cãi", "Mỹ phẩm"],
    categories: ["tranh-cai", "my-pham"],
    group: "Review Sài Gòn",
    content:
      "Nhận voucher trải nghiệm miễn phí ở Spa mẫu K, nằm xong thì nhân viên thay nhau tư vấn gần 2 tiếng, ép quẹt thẻ mua gói 15 triệu.",
    ai: "Khách phản ánh bị ép mua liệu trình đắt tiền sau buổi trải nghiệm miễn phí.",
    images: 0,
  },
  {
    id: "p16",
    at: "2026-12-06T16:20",
    subject: null,
    location: "Hội An, Quảng Nam",
    summary: "Du khách phản ánh bị chèo kéo mua vé thuyền với giá gấp ba ở khu phố cổ.",
    tags: ["Du lịch", "Tranh cãi"],
    categories: ["du-lich", "tranh-cai"],
    group: "Review Đà Nẵng",
    content:
      "Đi dạo phố cổ bị mời đi thuyền thả đèn, hỏi giá thì báo một kiểu, xuống thuyền xong thu gấp ba. Mọi người nên hỏi giá rõ trước.",
    ai: "Du khách phản ánh tình trạng chèo kéo, thu giá vé thuyền cao hơn báo trước.",
    images: 2,
  },
  {
    id: "p17",
    at: "2026-12-06T15:05",
    subject: ["Phòng khám mẫu L", "Phòng khám nha khoa"],
    location: "Thanh Xuân, Hà Nội",
    summary: "Bệnh nhân phản ánh phòng khám nha khoa tự ý tăng chi phí giữa liệu trình niềng răng.",
    tags: ["Y tế", "Tranh cãi"],
    categories: ["y-te", "tranh-cai"],
    group: "Hóng biến Hà Nội",
    content:
      "Hợp đồng niềng răng ghi trọn gói, đến tháng thứ 6 phòng khám báo phải đóng thêm vì đổi loại mắc cài. Phòng khám nói đã thông báo từ đầu.",
    ai: "Tranh chấp chi phí niềng răng phát sinh; phòng khám cho rằng đã thông báo trước.",
    images: 1,
    status: "responded",
  },
  {
    id: "p18",
    at: "2026-12-06T13:50",
    subject: null,
    location: "Biên Hòa, Đồng Nai",
    summary: "Clip xe tải chạy ngược chiều trên quốc lộ gây bức xúc; cảnh sát giao thông đang xác minh.",
    tags: ["Giao thông"],
    categories: ["giao-thong"],
    group: "Hóng biến Hà Nội",
    content:
      "Clip camera hành trình ghi lại xe tải đi ngược chiều gần 1km trên quốc lộ giờ cao điểm. Biển số đã được làm mờ khi đăng lại.",
    ai: "Xe tải chạy ngược chiều trên quốc lộ; cơ quan chức năng đang xác minh.",
    images: 1,
    status: "verified",
  },
  {
    id: "p19",
    at: "2026-12-06T12:15",
    subject: ["Shop mẫu M", "Shop thời trang"],
    location: "Quận 1, TP.HCM",
    summary: "Shop thời trang bị tố đăng ảnh mẫu lấy từ thương hiệu khác; shop gỡ ảnh và xin lỗi.",
    tags: ["Tranh cãi", "Thời trang"],
    categories: ["tranh-cai", "thoi-trang", "mua-ban-online"],
    group: "Review Sài Gòn",
    content:
      "Đặt váy theo ảnh của Shop mẫu M, nhận hàng khác hoàn toàn. Tìm lại thì ảnh là của một thương hiệu nước ngoài. Shop đã gỡ ảnh và nhắn xin lỗi.",
    ai: "Shop dùng ảnh sản phẩm của thương hiệu khác; đã gỡ ảnh và xin lỗi khách.",
    images: 4,
    status: "responded",
  },
  {
    id: "p20",
    at: "2026-12-06T11:30",
    subject: null,
    location: "Ninh Kiều, Cần Thơ",
    summary: "Chó thả rông cắn người đi bộ ở công viên; người dân đề nghị siết quy định nuôi thú cưng.",
    tags: ["Thú cưng", "Cư dân"],
    categories: ["thu-cung", "cu-dan"],
    group: "Cư dân Thủ Đức",
    content:
      "Sáng nay ở công viên có chó không rọ mõm chạy ra cắn một người đang tập thể dục. Mong mọi người nuôi chó thì xích và rọ mõm khi ra đường.",
    ai: "Chó thả rông cắn người tại công viên; cư dân kêu gọi tuân thủ quy định nuôi thú cưng.",
    images: 0,
  },
  {
    id: "p21",
    at: "2026-12-06T09:40",
    subject: ["Công ty mẫu N", "Công ty tuyển dụng"],
    location: "Toàn quốc",
    summary: "Nhiều người tố tin tuyển cộng tác viên online yêu cầu nạp tiền trước để nhận việc.",
    tags: ["Lừa đảo", "Việc làm"],
    categories: ["lua-dao", "viec-lam", "tai-chinh"],
    group: "Review Sài Gòn",
    content:
      "Nhận tin tuyển cộng tác viên làm nhiệm vụ online của Công ty mẫu N, làm vài đơn đầu được trả tiền, sau đó yêu cầu nạp 5 triệu để mở khóa nhiệm vụ.",
    ai: "Dấu hiệu lừa đảo việc làm online: yêu cầu nạp tiền trước để nhận nhiệm vụ.",
    images: 3,
    status: "verified",
  },
  {
    id: "p22",
    at: "2026-12-06T07:55",
    subject: ["Sân bóng mẫu O", "Sân bóng"],
    location: "Tân Bình, TP.HCM",
    summary: "Hai đội bóng phong trào cãi vã sau trận đấu; chủ sân cấm cả hai đội thuê sân.",
    tags: ["Thể thao", "Ẩu đả"],
    categories: ["the-thao", "au-da"],
    group: "Review Sài Gòn",
    content:
      "Đá giao hữu ở Sân bóng mẫu O, cuối trận hai bên cãi nhau vì một quả phạt đền rồi suýt đánh nhau. Chủ sân thông báo không cho hai đội thuê sân nữa.",
    ai: "Cãi vã giữa hai đội bóng phong trào; chủ sân đã cấm cả hai đội.",
    images: 0,
    status: "responded",
  },
  // ── Past 7 days ──
  {
    id: "p23",
    at: "2026-12-05T20:30",
    subject: ["Dự án mẫu P", "Dự án căn hộ"],
    location: "Thuận An, Bình Dương",
    summary: "Khách mua căn hộ tố chủ đầu tư chậm bàn giao hơn một năm, chưa có lịch cụ thể.",
    tags: ["Bất động sản", "Tranh cãi"],
    categories: ["bat-dong-san", "tranh-cai"],
    group: "Cư dân Thủ Đức",
    content:
      "Hợp đồng hẹn bàn giao quý 3 năm ngoái, đến giờ công trình vẫn dở dang. Khách mua đã gửi đơn tập thể, chủ đầu tư chỉ trả lời đang hoàn thiện hồ sơ.",
    ai: "Dự án căn hộ chậm bàn giao kéo dài; khách mua gửi đơn tập thể.",
    images: 5,
  },
  {
    id: "p24",
    at: "2026-12-05T15:10",
    subject: ["Quán mẫu Q", "Quán cà phê"],
    location: "Hoàn Kiếm, Hà Nội",
    summary: "Quán cà phê bị phản ánh thu phí ngồi ngoài vỉa hè không báo trước.",
    tags: ["Ẩm thực", "Tranh cãi"],
    categories: ["am-thuc", "tranh-cai"],
    group: "Hóng biến Hà Nội",
    content:
      "Gọi hai ly cà phê, lúc thanh toán bị cộng thêm phí chỗ ngồi view hồ, menu không ghi. Quán nói phí này áp dụng cuối tuần.",
    ai: "Quán thu thêm phí chỗ ngồi không niêm yết; quán cho rằng áp dụng cuối tuần.",
    images: 1,
    status: "responded",
  },
  {
    id: "p25",
    at: "2026-12-04T22:05",
    subject: ["Ca sĩ mẫu R", "Ca sĩ"],
    location: "Toàn quốc",
    summary: "Ca sĩ bị chỉ trích vì hủy show sát giờ; ban tổ chức thông báo hoàn vé.",
    tags: ["Showbiz", "Sự kiện"],
    categories: ["showbiz", "su-kien"],
    group: "Hóng biến Hà Nội",
    content:
      "Show diễn tối nay bị hủy chỉ 2 tiếng trước giờ mở cửa, khán giả từ tỉnh khác lên đã có mặt. Ban tổ chức thông báo hoàn vé trong 7 ngày.",
    ai: "Show diễn bị hủy sát giờ; ban tổ chức cam kết hoàn tiền vé.",
    images: 2,
    status: "verified",
  },
  {
    id: "p26",
    at: "2026-12-03T18:40",
    subject: null,
    location: "Hải Châu, Đà Nẵng",
    summary: "Phụ huynh phản ánh bữa ăn bán trú thiếu chất; nhà trường mời phụ huynh kiểm tra bếp.",
    tags: ["Học đường", "Ẩm thực"],
    categories: ["hoc-duong", "am-thuc"],
    group: "Review Đà Nẵng",
    content:
      "Ảnh khay cơm bán trú của con chỉ có ít rau và vài miếng thịt, mức tiền ăn lại không thấp. Trường đã mời đại diện phụ huynh vào kiểm tra bếp.",
    ai: "Phản ánh chất lượng bữa ăn bán trú; nhà trường mời phụ huynh giám sát.",
    images: 2,
    status: "responded",
  },
  {
    id: "p27",
    at: "2026-12-02T09:15",
    subject: ["Nhà xe mẫu S", "Nhà xe khách"],
    location: "Đà Lạt, Lâm Đồng",
    summary: "Hành khách tố nhà xe nhồi khách, thu thêm tiền hành lý ngoài giá vé.",
    tags: ["Giao thông", "Du lịch"],
    categories: ["giao-thong", "du-lich"],
    group: "Hội mê Đà Lạt",
    content:
      "Đi chuyến đêm của Nhà xe mẫu S, xe giường nằm mà xếp thêm người ngồi lối đi. Lúc xuống còn bị thu thêm 50k mỗi vali.",
    ai: "Nhà xe bị phản ánh nhồi khách và thu phụ phí hành lý.",
    images: 1,
  },
  {
    id: "p28",
    at: "2026-12-01T20:00",
    subject: ["Shop mẫu T", "Shop thú cưng"],
    location: "Bình Thạnh, TP.HCM",
    summary: "Người mua tố shop thú cưng bán mèo bệnh; shop đề nghị hỗ trợ chi phí thú y.",
    tags: ["Thú cưng", "Mua bán online"],
    categories: ["thu-cung", "mua-ban-online"],
    group: "Review Sài Gòn",
    content:
      "Mua mèo ở Shop mẫu T được 3 ngày thì mèo bỏ ăn, đi khám phát hiện bệnh truyền nhiễm. Shop hứa hỗ trợ một nửa chi phí điều trị.",
    ai: "Thú cưng mua về bị bệnh; shop đề nghị hỗ trợ một phần chi phí.",
    images: 2,
    status: "responded",
  },
  {
    id: "p29",
    at: "2026-11-30T14:25",
    subject: null,
    location: "Long Biên, Hà Nội",
    summary: "Cư dân chung cư tranh cãi về việc tăng phí gửi xe; ban quản trị tổ chức họp.",
    tags: ["Cư dân", "Tranh cãi"],
    categories: ["cu-dan", "tranh-cai"],
    group: "Hóng biến Hà Nội",
    content:
      "Thông báo tăng phí gửi xe máy lên gấp đôi từ tháng sau mà chưa lấy ý kiến cư dân. Ban quản trị hẹn họp cư dân cuối tuần.",
    ai: "Tranh cãi về tăng phí gửi xe; ban quản trị lên lịch họp cư dân.",
    images: 0,
  },
  {
    id: "p30",
    at: "2026-11-29T21:35",
    subject: ["Ví mẫu U", "Ví điện tử"],
    location: "Toàn quốc",
    summary: "Người dùng cảnh báo tin nhắn giả mạo ví điện tử yêu cầu cập nhật tài khoản.",
    tags: ["Lừa đảo", "Tài chính"],
    categories: ["lua-dao", "tai-chinh", "cong-nghe"],
    group: "Review Sài Gòn",
    content:
      "Nhận tin nhắn mạo danh Ví mẫu U báo tài khoản bị khóa, kèm đường link cập nhật thông tin. Ví đã đăng cảnh báo không gửi link qua tin nhắn.",
    ai: "Tin nhắn giả mạo ví điện tử nhằm lấy thông tin tài khoản; đơn vị đã cảnh báo.",
    images: 1,
    status: "verified",
  },
  // ── Past 30 days ──
  {
    id: "p31",
    at: "2026-11-27T19:50",
    subject: ["Khách sạn mẫu V", "Khách sạn"],
    location: "Nha Trang, Khánh Hòa",
    summary: "Khách tố khách sạn hủy phòng đã đặt mùa cao điểm, không hoàn cọc.",
    tags: ["Du lịch", "Lừa đảo"],
    categories: ["du-lich", "luu-tru", "lua-dao"],
    group: "Review Đà Nẵng",
    content:
      "Đặt phòng Khách sạn mẫu V trước 2 tháng, sát ngày khách sạn báo hết phòng và chỉ đồng ý hoàn 50% tiền cọc.",
    ai: "Khách sạn hủy phòng đã xác nhận và giữ một phần tiền cọc.",
    images: 2,
  },
  {
    id: "p32",
    at: "2026-11-24T08:10",
    subject: null,
    location: "Hòa Vang, Đà Nẵng",
    summary: "Người dân phản ánh khói đốt rác từ bãi tập kết ảnh hưởng khu dân cư.",
    tags: ["Môi trường", "Cư dân"],
    categories: ["moi-truong", "cu-dan"],
    group: "Review Đà Nẵng",
    content:
      "Chiều nào bãi rác gần khu dân cư cũng đốt, khói bay vào nhà, trẻ con ho suốt. Đã phản ánh lên tổng đài thành phố.",
    ai: "Khói đốt rác ảnh hưởng sức khỏe cư dân; đã phản ánh qua tổng đài.",
    images: 1,
  },
  {
    id: "p33",
    at: "2026-11-21T16:30",
    subject: ["Gym mẫu W", "Phòng gym"],
    location: "Quận 7, TP.HCM",
    summary: "Hội viên tố phòng gym đóng cửa chi nhánh, không chuyển hợp đồng như cam kết.",
    tags: ["Thể thao", "Tranh cãi"],
    categories: ["the-thao", "tranh-cai", "tai-chinh"],
    group: "Review Sài Gòn",
    content:
      "Mua thẻ tập 2 năm ở Gym mẫu W, chi nhánh đóng cửa thì được hứa chuyển sang chi nhánh khác, nhưng chi nhánh mới từ chối nhận hợp đồng cũ.",
    ai: "Hội viên bị từ chối chuyển hợp đồng sau khi chi nhánh phòng gym đóng cửa.",
    images: 0,
  },
  {
    id: "p34",
    at: "2026-11-18T10:45",
    subject: ["Bệnh viện mẫu X", "Bệnh viện tư"],
    location: "Tây Hồ, Hà Nội",
    summary: "Người nhà bệnh nhân phản ánh thái độ nhân viên tiếp đón; bệnh viện xin lỗi.",
    tags: ["Y tế"],
    categories: ["y-te"],
    group: "Hóng biến Hà Nội",
    content:
      "Đưa người nhà đi cấp cứu ban đêm, nhân viên tiếp đón lớn tiếng và để chờ lâu. Bệnh viện đã liên hệ xin lỗi và cho biết sẽ xử lý nhân viên.",
    ai: "Phản ánh thái độ tiếp đón tại bệnh viện; bệnh viện đã xin lỗi.",
    images: 0,
    status: "responded",
  },
  {
    id: "p35",
    at: "2026-11-15T13:20",
    subject: ["Shop mẫu Y", "Shop đồ gia dụng"],
    location: "Toàn quốc",
    summary: "Nồi chiên không dầu bán online bị phản ánh chập điện; shop thu hồi lô hàng.",
    tags: ["Mua bán online", "Công nghệ"],
    categories: ["mua-ban-online", "cong-nghe", "gia-dinh"],
    group: "Review Sài Gòn",
    content:
      "Nồi chiên mua ở Shop mẫu Y dùng tuần thứ hai thì phát tia lửa ở dây nguồn. Shop thông báo thu hồi lô hàng và đổi sản phẩm mới.",
    ai: "Sản phẩm gia dụng có dấu hiệu chập điện; shop đã thu hồi lô hàng.",
    images: 3,
    status: "verified",
  },
  {
    id: "p36",
    at: "2026-11-12T19:05",
    subject: null,
    location: "Thủ Đức, TP.HCM",
    summary: "Hàng xóm tranh cãi về loa kéo hát karaoke đến khuya cuối tuần.",
    tags: ["Tiếng ồn", "Cư dân"],
    categories: ["tieng-on", "cu-dan", "gia-dinh"],
    group: "Cư dân Thủ Đức",
    content: "Cuối tuần nào nhà đối diện cũng hát loa kéo đến 23h. Nhắc nhở thì bị nói lại là nhà mình nhà mình hát.",
    ai: "Tranh chấp tiếng ồn karaoke giữa hàng xóm vào cuối tuần.",
    images: 0,
  },
  {
    id: "p37",
    at: "2026-11-10T11:00",
    subject: ["Đơn vị mẫu Z", "Đơn vị vận chuyển"],
    location: "Toàn quốc",
    summary: "Nhiều shop phản ánh đơn vị vận chuyển làm thất lạc hàng, chậm đền bù.",
    tags: ["Giao hàng", "Mua bán online"],
    categories: ["giao-hang", "mua-ban-online"],
    group: "Review Sài Gòn",
    content:
      "Shop mình mất 12 đơn trong tháng với Đơn vị mẫu Z, mỗi lần khiếu nại phải chờ hơn một tháng mới được đền bù một phần.",
    ai: "Đơn vị vận chuyển bị phản ánh thất lạc hàng và chậm đền bù.",
    images: 1,
  },
  {
    id: "p38",
    at: "2026-11-08T17:40",
    subject: null,
    location: "Phú Quốc, Kiên Giang",
    summary: "Du khách phản ánh bãi biển công cộng bị rào chắn thu phí vào cửa.",
    tags: ["Du lịch", "Môi trường"],
    categories: ["du-lich", "moi-truong"],
    group: "Review Đà Nẵng",
    content:
      "Đi ra bãi biển thì thấy rào chắn và người thu tiền 50k mỗi người, nói là phí dọn vệ sinh. Không có biên lai.",
    ai: "Bãi biển công cộng bị rào chắn thu phí không biên lai.",
    images: 2,
    removed: true,
  },
];


/** Sample images cycled from the public/mock image pool (image-1..7). */
const SIZES: [number, number][] = [
  [1200, 800],
  [800, 1100],
  [1200, 900],
  [1000, 1000],
  [1200, 750],
  [900, 1200],
  [1200, 800],
];
const images = (n: number, seed: number): MediaItem[] =>
  Array.from({ length: n }, (_, i) => {
    const k = ((seed + i) % SIZES.length) + 1;
    const [width, height] = SIZES[k - 1];
    return {
      id: `img${i + 1}`,
      type: "image",
      src: `/mock/image-${k}.svg`,
      width,
      height,
    };
  });

const HOUR = 3600 * 1000;
const iso = (local: string, plusHours = 0) =>
  new Date(new Date(`${local}:00+07:00`).getTime() + plusHours * HOUR).toISOString();

export const EXTRA_POSTS: Omit<Post, "publishedAt">[] = ROWS.map((r) => ({
  id: r.id,
  postedAt: `${r.at}:00+07:00`,
  subject: r.subject && { name: r.subject[0], kind: r.subject[1] },
  location: r.location,
  summary: r.summary,
  tags: r.tags,
  categories: r.categories,
  status: r.status ?? "unverified",
  source: { group: r.group, url: "#" },
}));

export const EXTRA_DETAILS: Record<string, Omit<PostDetail, keyof Post | "verifiedLinks" | "author">> = Object.fromEntries(
  ROWS.map((r, i) => [
    r.id,
    {
      content: r.content,
      media: images(r.images, i),
      aiSummary: { text: r.ai },
      archive: {
        firstCrawledAt: iso(r.at, 0.5),
        lastUpdatedAt: iso(r.at, 2),
        externalId: `fb_${7600000 + (ROWS.length - i) * 3517}`,
        originalExists: !r.removed,
      },
    },
  ]),
);
