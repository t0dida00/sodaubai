import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostPageContent } from "@/features/posts/components/post-page";
import PostPage, { generateMetadata, generateStaticParams } from "./page";

const params = (id: string) => ({ params: Promise.resolve({ id }) }) as PageProps<"/posts/[id]">;

describe("/posts/[id]", () => {
  it("dựng sẵn trang cho mọi bài", async () => {
    const ids = (await generateStaticParams()).map((p) => p.id);
    expect(ids).toHaveLength(38);
    expect(ids).toContain("p38");
  });

  it("metadata riêng của từng bài; id lạ thì không lập chỉ mục", async () => {
    const m = await generateMetadata(params("p1"));
    expect(m.title).toMatch(/^Shop bị tố nhận cọc.* · Sổ Đầu Bài$/);
    expect(m.alternates?.canonical).toBe("/posts/p1");
    const missing = await generateMetadata(params("khong-co"));
    expect(missing.robots).toMatchObject({ index: false });
  });

  it("khung trang không đọc params: TopBar nằm ngoài Suspense, nội dung bài nằm trong", () => {
    // PostPage is no longer async; awaiting params here would let URL reading escape the Suspense boundary
    const tree = PostPage(params("p1"));
    expect(tree).not.toBeInstanceOf(Promise);
    const { container } = render(tree);
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector('[aria-label="Đang tải bài đăng"]')).toBeInTheDocument();
  });

  it("nội dung bài có sẵn trong HTML (render phía server), kèm JSON-LD", async () => {
    const { container } = render(await PostPageContent(params("p1")));
    expect(container.querySelector("h1")).toHaveTextContent(/^Shop bị tố nhận cọc/);
    expect(container).toHaveTextContent("Mình đặt cọc 500k");
    const scripts = [...container.querySelectorAll('script[type="application/ld+json"]')].map((s) =>
      JSON.parse(s.innerHTML),
    );
    expect(scripts.map((s) => s["@type"])).toEqual(["DiscussionForumPosting", "BreadcrumbList"]);
  });

  it("id không tồn tại: trả trang 404", async () => {
    await expect(PostPageContent(params("khong-co"))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
