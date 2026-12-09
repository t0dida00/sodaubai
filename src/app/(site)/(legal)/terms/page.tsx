import type { Metadata } from "next";
import { ContactEmail, LegalPage, Section } from "@/components/layout/legal-page";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng · Sổ Đầu Bài",
  description: "Điều khoản khi sử dụng Sổ Đầu Bài để tra cứu bài đăng công khai.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      intro="Khi dùng Sổ Đầu Bài, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng trang."
    >
      <Section title="1. Sổ Đầu Bài làm gì">
        <p>
          Sổ Đầu Bài tổng hợp các bài đăng công khai từ một số group mạng xã hội, rồi tóm tắt và phân loại để bạn tra
          cứu theo sự việc, khu vực, tên shop, thương hiệu, page hoặc người của công chúng.
        </p>
        <p>Sổ Đầu Bài không cho phép tra cứu thông tin của cá nhân bình thường.</p>
      </Section>

      <Section title="2. Nội dung chỉ là cáo buộc">
        <p>
          Bài đăng trên Sổ Đầu Bài là ý kiến và phản ánh của người dùng mạng xã hội. Chúng tôi không kiểm chứng tính
          đúng sai của từng bài. Mọi nội dung chỉ là cáo buộc, không phải kết luận về bất kỳ shop, thương hiệu hay người
          nào.
        </p>
        <p>
          Tóm tắt, phân loại và mức độ do AI tạo ra có thể sai hoặc thiếu. Hãy đọc bài gốc và tự đánh giá trước khi đưa
          ra quyết định.
        </p>
      </Section>

      <Section title="3. Bạn được và không được làm gì">
        <p>Bạn được tra cứu, đọc và dẫn link tới các bài trên Sổ Đầu Bài cho mục đích cá nhân.</p>
        <p>Bạn không được:</p>
        <ul>
          <li>dùng nội dung để quấy rối, đe dọa, bôi nhọ hoặc kêu gọi tấn công bất kỳ ai;</li>
          <li>truy tìm, liên hệ hoặc làm phiền người đăng và người xuất hiện trong bài;</li>
          <li>đăng lại nội dung mà bỏ đi lưu ý rằng đó chỉ là cáo buộc;</li>
          <li>thu thập dữ liệu hàng loạt bằng công cụ tự động khi chưa được đồng ý bằng văn bản.</li>
        </ul>
      </Section>

      <Section title="4. Yêu cầu gỡ hoặc đính chính">
        <p>
          Nếu bạn là shop, thương hiệu hoặc người được nhắc tới và cho rằng một bài sai sự thật, đã lỗi thời hoặc ảnh
          hưởng tới quyền riêng tư, hãy dùng nút “Yêu cầu gỡ bài” trên trang bài viết, hoặc gửi email tới{" "}
          <ContactEmail /> kèm:
        </p>
        <ul>
          <li>đường dẫn bài trên Sổ Đầu Bài;</li>
          <li>lý do yêu cầu gỡ hoặc nội dung cần đính chính;</li>
          <li>giấy tờ hoặc bằng chứng liên quan, nếu có.</li>
        </ul>
        <p>Chúng tôi sẽ xem xét từng yêu cầu và phản hồi qua thông tin liên hệ bạn để lại.</p>
      </Section>

      <Section title="5. Liên kết tới bài gốc">
        <p>
          Sổ Đầu Bài dẫn link tới bài gốc trên mạng xã hội. Chúng tôi không kiểm soát và không chịu trách nhiệm về nội
          dung hay việc bài gốc bị sửa, bị gỡ.
        </p>
      </Section>

      <Section title="6. Giới hạn trách nhiệm">
        <p>
          Sổ Đầu Bài được cung cấp theo hiện trạng. Chúng tôi không chịu trách nhiệm về thiệt hại phát sinh từ việc bạn
          dựa vào nội dung trên trang để đưa ra quyết định mà không tự kiểm chứng.
        </p>
      </Section>

      <Section title="7. Thay đổi điều khoản">
        <p>
          Chúng tôi có thể cập nhật điều khoản này. Ngày cập nhật lần cuối luôn ghi ở đầu trang. Tiếp tục dùng
          Sổ Đầu Bài sau khi điều khoản thay đổi nghĩa là bạn đồng ý với bản mới.
        </p>
      </Section>

      <Section title="8. Liên hệ">
        <p>
          Mọi câu hỏi về điều khoản, gửi email tới <ContactEmail />.
        </p>
      </Section>
    </LegalPage>
  );
}
