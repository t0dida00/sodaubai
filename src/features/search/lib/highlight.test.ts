import { describe, expect, it } from "vitest";
import { highlight } from "./highlight";

const marked = (text: string, q: string) =>
  highlight(text, q)
    .filter((s) => s.match)
    .map((s) => s.text);

describe("highlight", () => {
  it("tô từ khóa không phân biệt dấu và hoa thường, giữ nguyên chữ gốc", () => {
    expect(marked("Clip ở Cầu Giấy, Hà Nội", "cau giay")).toEqual(["Cầu Giấy"]);
    expect(marked("Shop bị tố nhận cọc", "NHAN COC")).toEqual(["nhận cọc"]);
    expect(marked("Đà Lạt", "da")).toEqual(["Đà"]);
  });

  it("ghép lại đúng chuỗi gốc", () => {
    const text = "Khách tố quán tính giá cao; quán đính chính";
    expect(
      highlight(text, "quán")
        .map((s) => s.text)
        .join(""),
    ).toBe(text);
    expect(marked(text, "quán")).toEqual(["quán", "quán"]);
  });

  it("từ khóa có dấu chỉ tô chỗ đúng dấu", () => {
    expect(marked("Quận 7: khách tố quán ăn", "quán")).toEqual(["quán"]);
    expect(marked("Quận 7: khách tố quán ăn", "quan")).toEqual(["Quận", "quán"]);
  });

  it("chỉ nối dấu cách khi cả hai bên đều khớp", () => {
    expect(marked("Shop mẫu A và shop khác", "shop")).toEqual(["Shop", "shop"]);
  });

  it("từ khóa rỗng hoặc 1 ký tự thì không tô", () => {
    expect(highlight("abc", "")).toEqual([{ text: "abc", match: false }]);
    expect(highlight("a b c", "a")).toEqual([{ text: "a b c", match: false }]);
  });
});
