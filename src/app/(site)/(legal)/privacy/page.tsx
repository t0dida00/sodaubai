import type { Metadata } from "next";
import { ContactEmail, LegalPage, Section } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư · Sổ Đầu Bài",
  description: "Sổ Đầu Bài thu thập, xử lý và bảo vệ dữ liệu như thế nào.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Chính sách quyền riêng tư"
      intro="Trang này giải thích Sổ Đầu Bài lưu những dữ liệu gì, dùng vào việc gì và bạn có quyền gì với dữ liệu đó."
    >
      <Section title="1. Dữ liệu từ bài đăng công khai">
        <p>Từ các group, trang (page) và trang cá nhân công khai đang theo dõi, chúng tôi lưu:</p>
        <ul>
          <li>nội dung bài đăng, ảnh và video đính kèm;</li>
          <li>tên group, trang hoặc trang cá nhân, thời gian đăng, đường dẫn bài gốc;</li>
          <li>tên của người hoặc trang đã đăng bài, như hiển thị trên bài gốc.</li>
        </ul>
        <p>
          Bài được hiển thị nguyên văn như bài gốc, kèm ảnh và video gốc. Chúng tôi không chỉnh sửa nội dung, không ẩn
          tên và không làm mờ hình ảnh.
        </p>
        <p>
          Tên người hoặc trang đã đăng bài được hiển thị cùng bài, như trên bài gốc. Chúng tôi không lưu ảnh đại diện
          hay trang cá nhân của người đăng.
        </p>
      </Section>

      <Section title="2. Dữ liệu khi bạn dùng Sổ Đầu Bài">
        <p>
          Sổ Đầu Bài không yêu cầu đăng ký tài khoản. Khi bạn truy cập, máy chủ có thể ghi lại nhật ký kỹ thuật như địa
          chỉ IP, loại trình duyệt và thời gian truy cập, để vận hành, chống lạm dụng và sửa lỗi.
        </p>
        <p>
          Khi bạn tìm kiếm, chúng tôi lưu riêng từ khóa và thời điểm tìm, không kèm địa chỉ IP, cookie hay thông tin nào
          cho biết ai đã tìm. Dữ liệu này chỉ dùng để thống kê số lượt tìm kiếm.
        </p>
        <p>
          Khi bạn bấm một từ khóa gợi ý trên trang chủ, chúng tôi chỉ cộng thêm một lượt bấm cho từ khóa đó trong ngày,
          không lưu gì về người bấm.
        </p>
        <p>
          Khi bạn mở một bài đăng, chúng tôi chỉ cộng thêm một lượt xem cho bài đó trong ngày, không lưu gì về người xem.
          Để một lần tải lại trang không bị tính hai lần, địa chỉ IP được giữ tạm trong bộ nhớ máy chủ tối đa 30 phút rồi
          bỏ đi, không ghi vào cơ sở dữ liệu. Số lượt xem dùng để thống kê những bài và đối tượng được quan tâm nhiều nhất.
        </p>
        <p>
          Khi bạn dùng nút “Đề xuất vụ việc”, chúng tôi lưu đường link bạn dán, ghi chú, và tên và email nếu bạn nhập
          (hai ô này không bắt buộc), không kèm địa chỉ IP hay cookie. Thông tin này chỉ dùng để biên tập viên xem xét
          bài viết và liên hệ lại với bạn khi cần. Đề xuất chưa được xử lý sau 24 giờ sẽ tự đóng, và mọi đề xuất được xoá 90
          ngày sau khi đóng.
        </p>
        <p>Chúng tôi không dùng cookie quảng cáo hay công cụ theo dõi của bên thứ ba.</p>
      </Section>

      <Section title="3. Chúng tôi dùng dữ liệu để làm gì">
        <ul>
          <li>hiển thị, tóm tắt và phân loại bài đăng để bạn tra cứu;</li>
          <li>giữ bản lưu khi bài gốc bị sửa hoặc gỡ, để thông tin không bị mất;</li>
          <li>bảo đảm trang hoạt động ổn định và an toàn.</li>
        </ul>
        <p>Chúng tôi không bán dữ liệu và không dùng dữ liệu cho quảng cáo.</p>
      </Section>

      <Section title="4. Chia sẻ dữ liệu">
        <p>
          Chúng tôi chỉ chia sẻ dữ liệu với nhà cung cấp hạ tầng (máy chủ, lưu trữ, xử lý AI) trong phạm vi cần thiết để
          vận hành trang, hoặc khi cơ quan nhà nước có thẩm quyền yêu cầu theo quy định pháp luật.
        </p>
      </Section>

      <Section title="5. Lưu trữ và thời hạn">
        <p>
          Bản lưu bài đăng được giữ tới khi không còn cần cho việc tra cứu; bài đã gỡ được xoá hẳn 48 giờ sau khi gỡ. Nhật ký
          kỹ thuật được xóa định kỳ. Từ khóa tìm kiếm, số lượt bấm từ khóa và số lượt xem bài được xóa sau 90 ngày.
        </p>
      </Section>

      <Section title="6. Quyền của bạn">
        <p>Nếu bạn là người, shop hoặc thương hiệu được nhắc tới trong một bài, bạn có thể yêu cầu:</p>
        <ul>
          <li>xem chúng tôi đang lưu những gì liên quan tới bạn;</li>
          <li>đính chính thông tin sai;</li>
          <li>gỡ bản lưu khỏi Sổ Đầu Bài.</li>
        </ul>
        <p>
          Để yêu cầu gỡ, dùng nút “Yêu cầu gỡ bài” trên trang bài viết; các yêu cầu khác, gửi tới <ContactEmail /> kèm
          đường dẫn bài trên Sổ Đầu Bài. Chúng tôi xử lý theo quy định pháp luật Việt Nam về bảo vệ dữ liệu cá nhân.
        </p>
        <p>
          Biểu mẫu yêu cầu gỡ lưu họ tên, email hoặc số điện thoại, quan hệ của bạn với bài và lý do bạn nhập, không
          kèm địa chỉ IP hay cookie. Thông tin này chỉ dùng để xem xét yêu cầu và liên hệ lại với bạn, và được xoá 90
          ngày sau khi yêu cầu được xử lý.
        </p>
      </Section>

      <Section title="7. Bảo mật">
        <p>
          Dữ liệu được lưu trên hạ tầng có kiểm soát truy cập và mã hóa khi truyền. Không hệ thống nào an toàn tuyệt
          đối; nếu phát hiện sự cố ảnh hưởng tới dữ liệu, chúng tôi sẽ thông báo theo quy định.
        </p>
      </Section>

      <Section title="8. Liên hệ">
        <p>
          Câu hỏi về quyền riêng tư, gửi email tới <ContactEmail />.
        </p>
      </Section>
    </LegalPage>
  );
}
