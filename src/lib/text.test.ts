import { describe, expect, it } from "vitest";
import { findTerm, normalize, parseTerms, phraseOf, prepare } from "./text";

describe("normalize", () => {
  it("bỏ dấu tiếng Việt và chuyển về chữ thường", () => {
    expect(normalize("Cầu Giấy")).toBe("cau giay");
    expect(normalize("Lừa đảo")).toBe("lua dao");
  });

  it("xử lý chữ đ/Đ", () => {
    expect(normalize("Đà Nẵng")).toBe("da nang");
  });

  it("cắt khoảng trắng hai đầu", () => {
    expect(normalize("  Shop  ")).toBe("shop");
  });
});

describe("so khớp từ khóa", () => {
  const find = (text: string, q: string) => findTerm(prepare(text), parseTerms(q)[0]);

  it("gõ không dấu thì khớp mọi dấu", () => {
    expect(find("Quán mẫu B", "quan")).toEqual([0]);
    expect(find("Quận 7", "quan")).toEqual([0]);
  });

  it("gõ có dấu thì phải đúng dấu", () => {
    expect(find("Quán mẫu B", "quán")).toEqual([0]);
    expect(find("Quận 7", "quán")).toEqual([]);
    expect(find("Đống Đa", "đa")).toEqual([5]);
    expect(find("Đà Lạt", "đa")).toEqual([]);
    // case-insensitive and Unicode-form-insensitive (NFD from the macOS keyboard)
    expect(find("QUÁN", "quán".normalize("NFD"))).toEqual([0]);
  });

  it("từ 1 ký tự phải là nguyên một từ", () => {
    expect(find("Shop mẫu A", "a")).toEqual([9]);
    expect(find("hàng", "a")).toEqual([]);
  });

  it("cụm từ: các từ liền nhau, giữ quy tắc dấu của từng từ", () => {
    const phrase = phraseOf(parseTerms("dong đa"));
    expect(findTerm(prepare("Quận Đống Đa"), phrase)).toEqual([5]);
    expect(findTerm(prepare("đóng cửa, Đà Lạt"), phraseOf(parseTerms("dong da")))).toEqual([]);
  });
});
