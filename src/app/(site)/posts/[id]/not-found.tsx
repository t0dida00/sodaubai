import { FileDashedIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { SearchBox } from "@/features/search/components/search-box";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { TopBar } from "@/components/layout/top-bar";
import { State } from "@/components/ui/state";

export default function PostNotFound() {
  return (
    <>
      <TopBar search={<SearchBox />} actions={<SuggestButton />} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-8">
        <State
          icon={<FileDashedIcon size={28} />}
          title="Không tìm thấy bài đăng"
          text="Bài đăng có thể đã bị gỡ khỏi hệ thống. Thử tìm theo tên shop, page hoặc khu vực."
          action={
            <Link
              href="/"
              className="mt-3 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-sm font-medium hover:border-brand hover:text-brand"
            >
              Về trang tra cứu
            </Link>
          }
        />
      </main>
    </>
  );
}
