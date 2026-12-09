@AGENTS.md

# Sổ Đầu Bài (Sodaubai) — app architecture

A dashboard for looking up "drama" (accusation/controversy posts) aggregated from the social media groups being tracked. The product is called **Sổ Đầu Bài** (written **Sodaubai** without diacritics: `SITE.name` / `SITE.alternateName` in `lib/site.ts`; it was called Dramadar before, which the folder names `dramarada` and `../dramadar-backend` still carry). The public site and all content are in Vietnamese; the **admin area is in English** (decided 2026-12-08: every label, button, message, aria-label and toast under `/admin`, the backend's admin messages included). Data comes from the Go backend in `../dramadar-backend` (PostgreSQL) when `BACKEND_URL` is set; otherwise from **mock data** in `src/server/mock` (local development without the backend, and every test).

This file covers **this service only** (the Next.js app). The backend is a separate service with its own `../dramadar-backend/CLAUDE.md` (crawler, classifier, analysis agents, media store, database); what follows only says what the backend does where the UI depends on it.

## Commands

```bash
npm run dev      # next dev
npm run build    # next build (must pass before a task is done)
npm run lint     # eslint (flat config, eslint-config-next core-web-vitals + typescript)
npm test         # vitest run
npx tsc --noEmit # type check
```

After every change: run the related tests + `tsc` + `lint` + `build`.

## Deployment

`Dockerfile` builds the production image from `output: "standalone"` (`next.config.ts`); `.github/workflows/image.yml` pushes it to `ghcr.io/t0dida00/sodaubai` on every push to `main`. The image is built **without a backend** (empty site; pages render from the backend on first visit): `BACKEND_URL` and `INTERNAL_TOKEN` are read at run time, while `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_CONTACT_EMAIL` are baked in from the repository variables `SITE_URL` / `CONTACT_EMAIL`. The server setup (compose, Caddy, backups) lives in `../dramadar-backend/deploy/`.

## Stack

- **Next.js 16.5** (App Router, Turbopack) — `cacheComponents` and `partialPrefetching` enabled in `next.config.ts`. The API differs a lot from older versions: read the docs in `node_modules/next/dist/docs/` before writing Next code.
- **React 19.3**, strict TypeScript, alias `@/*` → `src/*`.
- **Tailwind CSS v4** via the `@tailwindcss/turbopack` loader; color tokens are declared in `@theme` in `src/app/globals.css`.
- **TanStack Query v5** — all server data on the client.
- **Zustand v5** — search filter state.
- **ECharts v6** — charts (admin dashboard) through `components/ui/echart`: loads only the parts used (line, pie, grid, tooltip, legend, SVG renderer) on the client, follows resizes, passes the page font. Options are pure functions (`features/admin/lib/dashboard-charts.ts`, tested); colors are repeated from `@theme` there (ECharts cannot read CSS variables). Every chart has an `aria-label` and a "Xem số liệu" table with the same numbers. Tests mock `EChart`.
- **@phosphor-icons/react** — icons (use the `Icon`-suffixed names, e.g. `ArrowLeftIcon`).
- **Vitest + Testing Library** (jsdom).

## Folder structure

Organized **by feature**. Each component has its own folder containing the component file, its test and an `index.ts`; import through the folder (`@/components/ui/card`), never directly from the file.

```
src/
├─ app/                          # Routing only: thin pages/layouts/route handlers
│  ├─ layout.tsx, providers.tsx  # Be Vietnam Pro font, QueryClientProvider (no footer: each area brings its own)
│  ├─ (site)/                    # Public pages; layout.tsx adds SiteFooter
│  │  ├─ page.tsx                # "/" — HomeHero
│  │  ├─ search/page.tsx         # "/search" — TopBar + FilterBar + ResultsList
│  │  ├─ posts/[id]/page.tsx     # "/posts/[id]" — TopBar + <Suspense><PostPageContent/>; generateStaticParams, metadata; not-found.tsx
│  │  ├─ posts/[id]/takedown/    # "Yêu cầu gỡ bài" form (noindex)
│  │  └─ (legal)/                # /terms, /privacy (+ tests)
│  ├─ sitemap.ts, robots.ts      # /sitemap.xml (home, every post, legal pages), /robots.txt
│  ├─ admin/                     # Admin area (layout.tsx: noindex; robots-disallowed): login/ outside the shell;
│  │  └─ (app)/                  #   layout.tsx = AdminShell (sidebar); / (dashboard), posts/, posts/new, posts/[id], channels, automation, bots, settings
│  └─ api/                       # GET /api/posts, /api/posts/:id, /api/meta → server/posts.ts (errors → JSON 502); POST /api/search-log, /api/keyword-click, /api/takedown;
│                                #   GET /api/media/:key → the backend's stored copy of an image/video (streamed, ranges passed on)
├─ components/                   # Shared UI, knows nothing about the domain
│  ├─ ui/                        # section, state, select, tag-chip, highlighted, group-logo, pagination, button, data-table, echart, toast, media-viewer, source-media
│  └─ layout/                    # top-bar, brand, notebook-logo, site-footer, legal-page
├─ features/
│  ├─ search/                    # Home page + results page
│  │  ├─ components/             # home-hero, topic-list, tracked-groups, search-box, search-sync, filter-bar, results-list
│  │  ├─ hooks/                  # use-search (read/write filters in the URL), use-posts, use-search-log
│  │  ├─ lib/                    # highlight
│  │  └─ store/filter-store.ts   # Zustand: search box draft, lastSearchHref
│  ├─ suggest/                   # "Đề xuất vụ việc": SuggestButton + its dialog (top bar of subpages, under the home page's search box)
│  ├─ posts/                     # Post detail page
│  │  ├─ components/             # post-page (reads params, JSON-LD, skeleton), post-detail, post-card (author + group header, text, images stacked uncropped), verified-links ("Nguồn tham khảo"), related-posts
│  │  └─ lib/seo.ts              # metadata, description, JSON-LD (DiscussionForumPosting + BreadcrumbList)
│  └─ admin/                     # Editors' review area (see "Admin area")
│     ├─ actions.ts              # Server actions: login, logout, savePost, saveLinks, changeState, changeStates (bulk), createPost, saveChannel, setChannelActive,
│     │                          # saveNewsSource, setNewsSourceActive, saveBot, setBotStatus, loginBot, crawlChannel, crawlStatus, saveSettings
│     ├─ components/             # admin-shell (sidebar), admin-page, admin-header (login only), login-form, dashboard, dashboard-charts,
│     │                          # post-list (post-list: data + tabs, post-table: shared columns, post-filters, post-bulk-table), new-post-form,
│     │                          # review-page, review-workspace, links-editor, post-history, media-list, channel-manager, crawl-watcher, news-source-manager, bot-manager,
│     │                          # automation, settings-form, post-state-actions, marks, fields, takedown-list ("Yêu cầu gỡ")
│     ├─ lib/                    # form (FormData → API input), list-params (tab/page/filters ⇄ URL), source (post address → platform name), dashboard-charts (ECharts options)
│     └─ store/crawl-watch-store.ts  # Zustand: crawls just asked for, handed to CrawlWatcher (`followCrawl`)
├─ hooks/use-meta.ts             # Hook shared by several features
├─ lib/                          # Utilities shared by client + server
│  ├─ api.ts                     # fetch client + ApiError(status)
│  ├─ features.ts                # feature switches: AI_ENABLED (false: AI features hidden)
│  ├─ search-params.ts           # PostsQuery ⇄ URL, PAGE_SIZE, SEARCH_DEBOUNCE_MS
│  ├─ text.ts                    # normalize, parseTerms/findTerm: Vietnamese text matching
│  ├─ format.ts                  # Dates/numbers in vi-VN, Asia/Ho_Chi_Minh
│  ├─ constants.ts, categories.ts, site.ts
├─ server/                       # Server-only code
│  ├─ posts.ts                   # async data access (listPosts, getPost, getMeta, listPostIds, getRelatedPosts): backend or mock
│  ├─ backend.ts                 # Go backend client (/api/v1); "use cache" + cacheLife("minutes") except search
│  ├─ admin-api.ts               # Backend admin API client (Bearer token, never cached) + AdminApiError
│  ├─ admin-session.ts           # Session cookie, getEditor() (redirects to login), requireToken()
│  ├─ api-error.ts               # dataErrorResponse: JSON 502 for route handlers (re-throws Next internal errors)
│  └─ mock/                      # query.ts (sync queries over mock data; also used by tests as fixtures), posts.ts, details.ts, extra.ts, groups.ts, verified-links.ts
├─ types/post.ts                 # Domain types + API response types
├─ types/admin.ts                # Admin API types (AdminPost, Dashboard, Channel, NewsSource, BotAccount, AutomationOverview, Settings…)
└─ test/                         # setup.ts, navigation.ts (next/navigation mock), utils.tsx, admin-fixtures.ts
public/mock/                     # Mock images/videos
```

Adding new code:
- A component used by a single feature → `features/<name>/components/<component>/`; used by several features and domain-agnostic → `components/ui` or `components/layout`.
- Features don't import from each other unless truly necessary (currently `posts` only reads `lastSearchHref` from the `search` store).
- Data logic lives in `server/`; route handlers only parse the request and return the response.

## Data flow

```
URL /search?q&category&range&sort&page  ← source of truth for filters
  │ useSearchQuery()                              useSearchNavigate() (filter change → back to page 1)
  ▼                                                 ▲
ResultsList → usePosts → fetchPosts → GET /api/posts → listPosts() → Go backend | mock   SearchBox (350ms debounce), FilterBar
/posts/[id] (Server Component) → getPost(id) + getRelatedPosts(id) → props → PostDetailView
HomeHero → useMeta() → GET /api/meta → getMeta()   (groups, last update, topics that have posts, keywords from posts)
```

- **Server vs client**: `page.tsx` files are Server Components that only render the shell; everything that reads data is a client component using React Query. Components that read the URL (`useSearchParams`, `useParams`) must be inside `<Suspense>` so the page can still prerender with `cacheComponents`.
- **Filters**: the URL is the source of truth. The store only holds `draft` (the text being typed, synced from the URL via `SearchSync`) and `lastSearchHref` (so the "Quay lại kết quả" button returns to the right page). On `/search` the search box searches automatically 350ms after typing stops (`router.replace`); the "Tìm" button exists only on the home page.
- **Home page**: the keyword chips ("Đang được nhắc đến") and the topics ("Xem theo chủ đề") come from `/api/meta` (`keywords`: the subjects and places the most published posts are about, at most `HOME_KEYWORDS`; `topics`: the topics that have posts, in the order of `lib/categories.ts`). Nothing is hard-coded: **with no posts neither section is shown**, and with few topics there is no "Tất cả chủ đề" button. The topic tabs of the `/search` filter bar follow the same `topics` (plus "Tất cả" and the topic in the URL). A click on a keyword chip is counted: `POST /api/keyword-click` (keepalive) → the backend's `keyword_clicks` (keyword and day only; no-op on the mock).
- **Query keys**: `["posts", PostsQuery]` (`keepPreviousData`), `["post", id]` (no retry on 404), `["meta"]` (staleTime 5 minutes).
- **Keywords**: the backend keeps the keywords of published posts in a table (`post_keywords`, rebuilt with every change to a published post) and counts chip clicks per keyword and day (`keyword_clicks`, kept as long as the search log).
- **Data sources**: the backend when `BACKEND_URL` is set; the mock only with `USE_MOCK_DATA=1` (set by vitest and for the backend's golden export); otherwise an **empty site** (no posts, no groups, `lastUpdated` ""), never sample data. Every view has an empty-state message (home: "Chưa có bài viết nào được đăng…"; dashboard charts give way to a message when there is no activity). The contact address comes from `NEXT_PUBLIC_CONTACT_EMAIL` (legal pages say "chưa có email liên hệ" without it).
- **Telegram settings** (Cài đặt → "Thông báo Telegram"): on/off, chat ID and site address are saved with the other settings; the bot token is saved on its own (`saveTelegramToken`, password field, never sent back: only `telegramTokenSet`), "Gửi tin nhắn thử" checks the setup (`testTelegram`).
- **Post suggestions** ("Đề xuất vụ việc"): `SuggestButton` (`features/suggest`) sits in the `TopBar`'s `actions` slot on every subpage and under the home page's search box, the same tinted pill (`bg-blip`, rounded) in both places. It opens a dialog: "Link bài viết" (required, http/https), "Ghi chú", "Tên" and "Email" (both optional), "Hủy" / "Gửi" → `POST /api/post-request` → the backend's `POST /post-requests` (422 with its Vietnamese message when refused, rate-limited like takedown requests; 503 on the mock). Stored without IP or cookie; the editors are told (Telegram, a count only) and see it under "Request posts". The privacy page (section 2) describes it.
- **Search log**: `useSearchLog` (results list) posts the keyword to `/api/search-log` once it has been unchanged for 2s, once per keyword per tab. Keyword and time only — no IP, cookie or user id; the backend keeps it 90 days (see the privacy page). No-op on the mock.
- **Errors**: `lib/api.ts` throws `ApiError` with `status` and a message taken from `body.error`. The UI distinguishes 404 from other errors (which get a retry button).

## Mock API (`/api/posts`)

- `q`: every term must appear in the summary, location, subject, tags or group name (`parseTerms`/`findTerm` in `lib/text.ts`). A term typed without diacritics matches any diacritics; a term typed with diacritics must match them exactly ("quán" does not match "Quận"); a 1-character term must be a whole word. Multiple terms: posts containing the exact contiguous phrase rank first, each group still ordered by `sort`. Highlighting (`features/search/lib/highlight.ts`) uses the same rules.
- `category`: `all` or one of the 25 topics in `lib/categories.ts` (`au-da`, `lua-dao`, `tranh-cai`, …; the same list as the backend's `post.Categories` and the analysis agent's `Topics`) — a post can belong to several categories.
- `range`: `today | 7d | 30d | all`, **default `7d`** ("7 ngày qua"; `DEFAULT_QUERY` in `lib/search-params.ts`, the same as the backend's `DefaultQuery`), so it is the value left out of the `/search` URL. "Today" ("Hôm nay") is computed in Vietnam time (UTC+7). "Now" is pinned to `LAST_UPDATED` so results are stable.
- `sort`: `newest | oldest` by `postedAt`.
- `page`: positive integer, default 1; `PAGE_SIZE = 10` posts per page (`lib/search-params.ts`). An out-of-range page returns the last page.
- Response `{ items, total, matched, page, pageSize }`: `items` are the posts on the current page; `matched` = number of posts matching all filters (used for pagination); `total` = number of posts in the time range (before category/q are applied).
- On the `/search` URL, `page=1` is never written; every filter/keyword change through `useSearchNavigate` goes back to page 1.
- Mock data: p1–p8 in `server/mock/posts.ts`/`details.ts`, p9–p38 in `server/mock/extra.ts` (20 posts "today", 28 within 7 days, 38 total).
- Post detail = `POSTS[id]` merged with `DETAILS[id]` and `VERIFIED_LINKS[id]` (`server/mock/verified-links.ts`, may be empty); missing POSTS or DETAILS → 404.

## Detail page & SEO

- Data is fetched on the server and passed as props (no React Query) so the post content is in the HTML. `page.tsx` **does not await `params`**: the page shell (TopBar) sits outside, and `PostPageContent` (which reads the id) is inside `<Suspense fallback={<PostPageSkeleton/>}>` — so the shell is shared by every post and navigation is instant (Partial Prefetching). `generateStaticParams` returns every id; an unknown id → `notFound()` and `noindex` metadata.
- Layout: serif title (the only h1) → [original post | aside: AI summary ("Tóm tắt của AI", only when `AI_ENABLED`), archive info ("Thông tin lưu trữ")] → **"Nguồn tham khảo"** (verified press links, N links stacked vertically, always shown even when empty) → **"Bài viết tương tự"** (`getRelatedPosts`: posts sharing the most tags first, topped up with the newest posts, at most 4).
- Images and videos of the post (`PostCard`): stacked one under the other at full width, each whole at its own proportions (`object-contain`, never cropped; capped at 640px high), at most 5 with "+N" on the last; a click opens `MediaViewer`.
- **Media has two addresses** (`MediaItem`): `src` is the file at the source (as crawled) and is **used first**; `fallbackSrc` (and `fallbackPoster` for a video's thumbnail) is the backend's stored copy, used when the source's address no longer works, and absent until the copy exists (the backend copies media **only once a post is published**, so drafts on the review screen have no fallback). Every crawled image/video goes through `SourceImage` / `SourceVideo` (`components/ui/source-media`), which switch to the fallback on a load error (also one that happened before hydration; a video's poster in the viewer uses the stored copy directly, as a failing poster gives no event). The fallback address is `/api/media/:key`, this app's streaming proxy to the backend's media store (ranges passed on; 404 on the mock and once the post is taken down). The mock has no stored copies.
- Original post link: `rel="ugc nofollow noopener noreferrer"`; reference links: `rel="noopener noreferrer"`. The JSON-LD has `citation` = the reference URLs.
- `/search` is `noindex, follow`. Set `NEXT_PUBLIC_SITE_URL` when deploying (used for canonical, sitemap, OG).

## Working with the backend

- The backend's own architecture, rules and commands are in `../dramadar-backend/CLAUDE.md`; a change to the API contract is made on both sides together.
- `BACKEND_URL` (server-only, e.g. `http://localhost:8080`) switches `server/posts.ts` from the mock to the Go backend (`/api/v1/...`). The browser still only calls this app's `/api/*` routes.
- **Calls to the backend** carry `backendHeaders()` (`server/backend.ts`): `INTERNAL_TOKEN` (server-only, the same secret as the backend's; required by it when it has one) as `x-internal-token`, and, for calls made for a visitor (search `/api/posts`, `/api/search-log`, `/api/media`, admin login), their address as `x-client-ip`, for the backend's per-visitor rate limits and login throttling. Cached reads send no visitor. `clientIp()` reads the header named by `CLIENT_IP_HEADER` (e.g. `cf-connecting-ip`), else the **last** `X-Forwarded-For` entry: the reverse proxy in front must append the client's address (nginx `$proxy_add_x_forwarded_for`), since Next.js keeps a header the visitor sent. The address is never stored or logged.
- The backend must also be reachable at **build time**: `generateStaticParams` and the sitemap list post ids from it. With no posts, `generateStaticParams` returns a placeholder id (cacheComponents requires at least one), which renders not-found.
- Post details, related posts, ids and meta are cached for minutes (`cacheLife("minutes")`); search is fetched on every request. New posts render on first visit and are then cached (ISR with Cache Components).
- Post details, related posts, ids and meta carry the `PUBLIC_POSTS_TAG` cache tag; admin actions expire it (`updateTag`) when a change affects public posts.
- The contract is `types/post.ts`. `server/mock/query.ts` is the reference implementation: the backend's contract tests compare its responses with golden files captured from this app's mock API (`../dramadar-backend/tools/export-mock`). When changing a rule in `mock/query.ts` or `lib/text.ts`, change the backend too and regenerate its golden files.

## Admin area

- Layout: every logged-in page sits in `AdminShell` (left sidebar: Dashboard, Bài viết with the draft count, Kênh lấy tin, AI Automation (only when `AI_ENABLED`), Bot account, Cài đặt; editor + logout at the bottom; a drawer below `lg`). The active item comes from `usePathname` inside `<Suspense>` (needed for `posts/[id]`). Login redirects to `/admin` (dashboard).
- Screens: dashboard (key numbers, "Cần chú ý" alerts for blocked bots (+ silent workers and paused automation when `AI_ENABLED`), 14-day activity chart (new vs published posts), post-views-per-day chart with the **hot keywords** (the subjects of the posts viewed the most, first name only; counted from public post page views through `ViewBeacon` → `/api/posts/[id]/view`, not from searches), hot topics and hot tags donuts (top 5 + "Khác"), review queue → `/admin/posts/[id]`, hot topics and tags over 7 days); posts + "Đăng bài thủ công" (`/admin/posts/new` creates a draft with `origin: "manual"` that goes through the normal review); channels, split in two sections: **Kênh nguồn** (the Facebook groups, pages and profiles the crawler fetches originals from; a post whose author is the channel itself, a page's own post, shows the name once on the public page; table columns #, Kênh, Bot, then the rest; each channel can be assigned one crawler account, "Bot", optional, chosen in its form, shown with its status when it is not running; add, edit, pause; changes expire `PUBLIC_POSTS_TAG` because `/meta` lists them) and **Kênh báo chí** (news sites the AI searches for reputable articles: name + domain, a pasted address is reduced to the domain by the backend; add, edit, pause; not public, so only `refresh()`; "Số lượng bài" counts verified links on that domain); automation (read-only: switches, workers, 24h stats, recent runs; 404 while AI is disabled); bot accounts; settings.
- Every list of records in the admin is a `DataTable` (`components/ui/data-table`: columns with `cell(row)`, optional `expanded(row)` for an inline edit form, `empty`, `minWidth` with sideways scrolling inside the table on phones). Row actions sit in the last column with `size="sm"` buttons and `aria-describedby` pointing at the row's title. Posts tables offer the allowed state changes (`STATE_TRANSITIONS` in `lib/constants.ts`, mirroring the backend) through `PostStateActions`; publishing and taking down ask for a second click. **Taking down needs a reason** (`RemovalReasonFields`: one of `REMOVAL_REASON_LABEL` + an optional note, required for "Khác"), in the row, the bulk bar and the review screen; it is stored with the post (`removal`), shown in the "Lý do" column of the Đã gỡ tab (`columnsFor`), on the review screen and in the history. The posts page also has **bulk actions** (`BulkPostTable`): a checkbox per row and one in the header for the whole page, and a bar above the table with the same state changes for the chosen posts (same second click). The `changeStates` action changes them one by one through the backend, returns `done` (toast "… : N bài") and, when some failed, an `error` shown in the bar; the selection is kept then. The table itself and its columns live in `post-list/post-table.tsx`, shared with the dashboard's server-rendered queue.
- **Request posts** (`/admin/requests`, `features/admin/components/request-list`; sidebar badge = open suggestions): the posts suggested from the public site. Tabs Open / Done / Dismissed (`?status=`, `?page=`; 20 a page, `Pagination`), columns: checkbox, #, Link (260px wide, truncated, new tab), Source, Note, From (name and mailto email, or "Anonymous"), Date (sent, and when/by whom it was handled). **Source** is the link's platform only (`sourceName`: Facebook, Threads, Instagram, X from `SOURCE_PLATFORMS`; else the site's host), worked out from the address; nothing is fetched and the link is not sent to an outside service. Each open row has "Check" (not built yet: a toast says so) and "Dismiss"; handled rows have "Reopen". Like the posts list, a header checkbox and a bulk bar act on the chosen requests at once (`decidePostRequests` → `POST /admin/post-requests/status {ids, status}`: "Dismiss (N)" on open ones, "Reopen (N)" on handled ones; toast "Dismissed: N requests"; the selection is kept and the error shown when it fails). The backend also accepts `done`, which no button sets yet. `/admin/posts/new?url=` still fills in a manual post's link. An open request nobody handles is **dismissed by the system after `POST_REQUEST_PATIENCE_HOURS` (24)** (each open row shows "Auto-dismissed at …"; a system-dismissed one shows `SYSTEM_ACTOR`), and handled requests are deleted after `POST_REQUEST_RETENTION_DAYS` (90).
- **Takedown requests** ("Yêu cầu gỡ bài", `/admin/takedowns`; only from the public form, there is no manual entry; sidebar badge = open requests): sent from the public post page's "Yêu cầu gỡ bài" link (`/posts/[id]/takedown`, `TakedownForm` → `POST /api/takedown` → backend; 503 with the contact email on the mock). Tabs Chờ xử lý / Đã xử lý / Bỏ qua (`?status=`); a row's "Xử lý" opens the post's own "Gỡ bài" (`PostStateActions`) when it is still public, a note, and "Đã xử lý" / "Bỏ qua" / "Mở lại" (`setTakedownStatus`, toast). The post history shows it ("Xử lý yêu cầu gỡ bài: …"). Handled requests are deleted after `TAKEDOWN_RETENTION_DAYS` (90); an open request is never closed automatically; the privacy page (section 6) and terms (section 4) describe the form.
- **Title search** on the posts page: "Tìm theo tiêu đề" in `PostFilters` (`title` in the URL, `ListFilters.title`; searches `SEARCH_DEBOUNCE_MS` after typing stops with `router.replace`, back to page 1, kept across tabs). Title only, with or without diacritics (the backend matches the folded title).
- **Drafts about to be rejected**: each crawled draft carries `expiresAt` (shown under its time as "Tự từ chối lúc …"); the dashboard's "Cần chú ý" lists, per label, the drafts the backend will reject within `EXPIRING_WITHIN_HOURS`, and the review queue points at labels it is not showing (`expiringDrafts` of the draft list) so Unknown/Irrelevant posts do not expire unseen.
- Bot accounts store only the bot's name, the account's name or profile link (optional, for people to recognise it) and the **name** of the secret on the crawler host; never ask for or store cookies/passwords. The table shows #, account, bot name, status, secret, last used, last updated. Editors only activate or pause; re-activating an account the crawler stopped (checkpoint/error) needs an inline confirmation. The crawler never works around a checkpoint.
- Editors review crawled posts before they go public: `/admin/login` → `/admin/posts` (tabs Chờ duyệt / Đã đăng / Đã từ chối / Đã gỡ with counts; drafts most recently crawled first, and within one crawl the newest post first; the first column is "#", numbered across pages; then "Phân loại" (`relevance`: Relevant / Irrelevant / Unknown, whether the post is drama or breaking news that concerns Vietnam; English labels at the owner's request; filled by the backend's Jev classifier, Unknown when it has not judged the post or was not sure); "Nguồn" names the platform from the post's address (`sourceName`, `SOURCE_PLATFORMS`) and opens the original post in a new tab; "Cách lấy" is Tự động / Thủ công. Above the table, `PostFilters` filters by Phân loại, Kênh and Cách lấy; the filters live in the URL (`relevance`, `group`, `origin`; `lib/list-params.ts`), a change goes back to page 1, and the tab counts follow them. **Every tab, the review queue included, opens on all its posts** (`defaultRelevance`, decided 2026-12-09; the queue used to open on Relevant posts); switching tabs keeps channel and origin and resets the label to the default. The sidebar's draft count is always every draft) → `/admin/posts/[id]` (the post exactly as crawled: text with its images/videos under it, then the editable fields (title, subject, location, topics, verification), AI analysis (when `AI_ENABLED`), archive info, news links, history). Requires `BACKEND_URL`; there is no mock admin. Accounts come from the backend's `cmd/editor`.
- Auth: the backend session token sits in an httpOnly cookie (`sodaubai_admin`, path `/admin`) and is sent as a Bearer token from server code only; the browser never calls the backend. Pages call `getEditor()` inside `<Suspense>` (cookies are per request; the page shell stays static). Every server action checks the session itself; a 401 clears the cookie and redirects to login.
- Data is fetched in Server Components and passed as props; mutations are server actions returning `{ error?, doneAt? }` with the backend's Vietnamese message. After a change: `updateTag(PUBLIC_POSTS_TAG)` if the post is or was published, otherwise `refresh()`.
- **Every action that goes through shows a toast** in the bottom-right corner (`Toaster` is mounted once in `AdminShell`; Zustand store, 4s, at most 3). Work that goes on in the background uses `toastProgress(text)` instead: a toast with a spinner that stays until `.done(text)` (then it leaves like any toast) or `.dismiss()` (failure). Call `toast("Đã …")` after an awaited action without `error`; wrap `useActionState` actions with `withToast(action, message)` (a form that closes or remounts on success would never run an effect). Errors stay inline next to the control, never in a toast. `createPost` returns `{ href }` instead of redirecting, so the form can show its toast and then `router.push`.
- Forms submit through `onSubmit` + `startTransition(() => action(fd))`, not `<form action>`: React resets uncontrolled forms after a form action, which would wipe the editor's text when the backend refuses it.
- The review screen is remounted (`key` from the saved fields) after every save, so it restarts from the saved values. While it has unsaved edits the sticky action bar only offers Save/Discard; publishing and taking down need an inline confirmation. The post's text is not editable and there is no media section or blur state: publishing shows the post as crawled.
- **Crawled drafts nobody handles are rejected after 24 hours** by the backend (no edit, news link or state change by an editor within `DRAFT_PATIENCE_HOURS` of the crawl or of the last action; manual drafts are never rejected this way). The history shows it as "Tự động từ chối…" by `SYSTEM_ACTOR` ("Hệ thống": an `AuditEntry` with `editor: ""` and `details.auto`), the drafts tab and a crawled draft's status line say so.
- **Rejected and revoked posts are deleted after 48 hours** by the backend (counted from the rejection or the revocation), with their media and news links; their audit entries and takedown requests stay without the post. The review screen of a rejected or revoked post says so; the privacy page (section 5) too.
- **Posts are published exactly as crawled** (decided on 2026-12-07): the public page shows the post's `content` verbatim and every image/video as crawled. The admin API has no separate raw text (`contentRaw`). Nothing is edited, redacted or blurred, and editors cannot change the text; they can only publish, reject or take a post down.

## AI features (disabled) and what the backend fills in

### Current state

- **Form fields are 16px or more** (`text-base`; the home search box 17px): below 16px, Safari on iPhone zooms the page in when a field gets the focus. This covers every input, textarea and select, public and admin, and the shared classes (`inputClass`/`selectClass` in `features/admin/components/fields`, the public forms' `fieldClass`, `components/ui/select`). `src/test/field-font-size.test.ts` fails on a field with `text-xs`, `text-sm` or `text-[<16px]`.
- **Admin language**: English. `app/admin/layout.tsx` wraps the admin in `lang="en"` (the root `<html>` stays `vi`). Admin labels live in `lib/constants.ts` (states: Pending review / Published / Rejected / **Revoked**; actions: Publish / Reject / Back to review / **Deny**; takedowns are "**Revoke requests**" with statuses Open / **Done** / Dismissed). Kept in Vietnamese on purpose: topic names (`CATEGORY_LABEL`), removal reasons (`REMOVAL_REASON_LABEL`, the same wording as the public side), and post content. A label the public form also uses has an admin twin (`TAKEDOWN_RELATION_LABEL` / `TAKEDOWN_RELATION_ADMIN_LABEL`). Shared UI takes `lang="en"` in the admin (`Pagination`, `MediaViewer`; default `vi`). `server/admin-api.ts` turns the backend's few shared Vietnamese messages into English (`SHARED_MESSAGES`). Older notes below may still quote the former Vietnamese labels.
- **Monitor** (`features/admin/components/monitor`): read-only logs from the backend's `/admin/monitor/*`, all four on **one page**, `/admin/monitor` (`MonitorBoard`): "Crawl log", "Post log", "Revoke log", "Settings log" (`MONITOR_TABS`), each in a `<section id="<tab>">` (`crawl`, `posts`, `takedowns`, `settings`). In the sidebar "Monitor" links to `/admin/monitor#crawl` (`NavItem.target`) and is a tree (`NavItem.children`) whose links jump to the sections (`/admin/monitor#<tab>`); a caret button next to it collapses or expands the tree (expanded while the page is open). While the page scrolls, `SectionSpy` keeps the URL's hash on the section being read (the last heading above 160px, the last section at the end of the page; `replaceState` through `setHash`, which also tells `useHash` in `features/admin/hooks/use-hash.ts`), and the sidebar marks that section (`aria-current="location"`). Without a hash the page starts on `#crawl`; a hash in the address is left for the browser to scroll to. Each log is a `LogPanel` (`log-trace.tsx`): a trace in a box of **fixed height** (420px, scrolling inside), one monospace line per entry (`formatLogTime` to the second, a level, the message truncated; click a line to read it whole), newest first, loading `LOG_PAGE_SIZE` (50) more through the `loadCrawlLog` / `loadActivityLog` actions whenever the end of the box is in view (IntersectionObserver rooted at the box, re-observed after each load; entries de-duplicated by id). Above it a filter form: **Status** and **From / To** (whole days in Vietnam time, both included; an end before the start is refused inline), applied together with "Apply" (which remounts the list, so loading starts again from the newest entry) and reset with "Clear". Status is the crawl's outcome (`CRAWL_OUTCOME_LABEL`) in the crawl log, and in the activity logs what the action did (`kind`, `ACTIVITY_KIND_LABEL`: created / edited / published / rejected / revoked / back to review; done / dismissed / reopened; settings / channel / bot account / news site), which is also the line's level, the actor ("Hệ thống"/`SYSTEM_ACTOR` for the backend's own actions) opening the message. Post actions are worded by `describeAction` (post history), the rest by `describeActivity` with `SETTING_LABEL`.
- **AI is disabled**: `AI_ENABLED = false` in `lib/features.ts`. While false the UI hides the AI summary (public post page, review screen), the "AI Automation" sidebar item, dashboard metric and alerts (`/admin/automation` returns 404), and the AI fields of the settings. The settings form sends their saved values back as hidden inputs, so saving does not clear them. The SEO description uses the published `content` instead of the AI summary. Tests mock the flag with `vi.hoisted` + `vi.mock("@/lib/features")` to cover both states.
- **Crawling** is done by the backend (Facebook groups; from 07:00 Vietnam time every day, then at each channel's interval; see its CLAUDE.md). The admin drives it with two buttons: "Đăng nhập" on a bot account row (`loginBot`: waits while the login window is open on the backend's machine, up to 5 minutes) and "Quét ngay" on an active channel that has a bot (`crawlChannel`: only **queues** the crawl and returns at once, with a toast). The channel then carries `crawlState` (`queued` | `running`) and `lastCrawl`, and its row shows "Đang chờ quét…" / "Đang quét…" **in place of all its buttons**. `CrawlWatcher` (mounted once in `AdminShell`, renders nothing) follows the crawls on **every admin page**: it polls the `crawlStatus` action on load, on every page change, when the browser tab is shown again, right after a crawl is asked for (`followCrawl`), every 3s while one is queued or running, and every 30s otherwise while the tab is shown (so a scheduled crawl shows up by itself). Each crawl has **one progress toast** (`toastProgress`: spinner, stays on screen across pages) until it ends, when it becomes the confirmation with the number of new drafts; a failed crawl takes the toast away and its reason shows in the row. When a crawl's state changes the watcher calls `router.refresh()`, which is what updates the channel list. The buttons need the backend started with the crawler on (`make run` does); otherwise the backend's message is shown next to the row.
- **Relevance** (`relevance` on admin posts: `relevant` | `irrelevant` | `unknown`) is set by the backend's classifier, independent of `AI_ENABLED`: relevant = drama or breaking news **that concerns Vietnam** (about Vietnamese people, in Vietnam or abroad, or something that happened in Vietnam); `unknown` when it has not judged the post or was not sure. It only labels: nothing is rejected or published by it. Shown as the "Phân loại" column and filter.
- **Analysis** by the backend, also independent of `AI_ENABLED`, fills on new drafts: **duplicates** (a repeated post is removed: the backend rejects it at once, it never shows in the admin lists or counts, and it is deleted 48 hours later; until then the kept post shows "+N bài trùng nội dung"), **topics** (→ `categories` + `tags`, at most 3), **location** and **participants** (names taken from the post; shown in the admin posts table (columns "Địa điểm", "Participants" and "Tác giả" (the post's `author`), a dash when empty; under the title in the dashboard's compact queue, which also has the "Phân loại" column) and read-only on the review screen as "Các bên liên quan", with "Chấp nhận" to copy them into the subject; **not public**). A field without information stays empty and fields an editor filled are never overwritten.
- Not built: AI titles (the title is the post's first line until an editor rewrites it), AI summaries, the press-link checker. `aiSummary` stays in the contract but is not shown.
- **There is no confidence score** (no "Độ tin cậy" or `aiConfidence`, no `minDramaConfidence` setting): removed from the contract, the backend, the mock and the UI. Do not add it back.

The ingestion pipeline itself (sources, batching, agents, media storage, what is planned and what is built) is described in `../dramadar-backend/CLAUDE.md`.

**No redaction** (decided on 2026-12-07, replacing an earlier admin-only rule): `content` and media are shown publicly exactly as crawled. `author` is public (see "Conventions"). `participants` exist and are shown to editors only (see "Current state"); showing them publicly is a separate decision, and the privacy page would have to say so.

## Domain (`types/post.ts`)

- `Post`: `subject` = a shop/brand/page/public figure, or `null` if it is just an event. `status`: `verified | unverified | responded`. There is **no severity or score** ("mức độ"/"điểm"): removed from the contract, the backend (migration `00006_drop_severity`), the mock and the UI; do not add it back.
- **Topics and tags are one thing**: a post's `tags` are its `categories` written as labels (`lua-dao` → tag "Lừa đảo", shown "#Lừa đảo"). The admin forms have no tag field; `topicTags()` in `features/admin/lib/form.ts` fills `tags` from the selected topics on every save and on manual posts.
- `PostDetail` extends `Post` with `content` (the text as crawled), `author` (the poster's name as on the original, `""` when not known), `media` (images/videos as crawled, nothing blurred; each with the source's `src` and, once copied, our `fallbackSrc`), `aiSummary` (`{ text }`, shown only when `AI_ENABLED`), `archive`. There are **no reaction, comment or share counts** (`engagement`): removed from the contract, the backend, the mock and the UI; do not add them back.

## Conventions

- **Content & privacy**: posts are shown as crawled, without redaction or blurring (see "Admin area"); the poster's **name** is stored (`posts.author`, read by the crawler from the post; decided on 2026-12-08) and shown in the admin (posts table column "Tác giả", the dashboard queue, the review screen: "Tác giả: …" or "Chưa rõ") **and on the public post** (`PostDetail.author`: the post's header reads "<author> trong <group>", the JSON-LD names it as `author`; a post crawled without a name shows "Bài đăng trong <group>" and never claims an anonymous member; made public at the owner's request on 2026-12-08, and the privacy page says so). The avatar and profile address are not stored. Content consists of allegations: keep the disclaimer lines as they are. People named in a post can ask for it to be taken down (privacy page, section 6): keep "Gỡ bài" working. The legal pages must describe what the app really does: update them whenever this behavior changes.
- **Language**: code comments and documentation (README, CLAUDE.md, …) are written in **English**. User-facing text — UI copy and error messages shown in the UI — is in **Vietnamese**.
- Dates/times are always formatted through `lib/format.ts` (vi-VN, `Asia/Ho_Chi_Minh`); don't call `toLocaleString` ad hoc.
- Labels/options come from `lib/constants.ts`, never hard-coded in components.
- Colors use Tailwind tokens (`bg-page`, `bg-surface`, `border-line`, `text-ink`, `text-muted`, `text-faint`, `brand`, `brand-dark`); add new colors to `@theme` in `globals.css`.
- Newspaper style: white background, **no cards/bordered boxes**. Each section opens with a 1px gray rule (`Section`/`SectionTitle`), list items are separated by `border-line`. `brand` blue is only an accent (selected tab, hover, icons); post titles are `text-ink`. `font-serif` (Noto Serif) is only for the post title on the detail page and legal page titles.
- **Icons inside controls** sit 12px from the control's edge, the same inset as its text (`px-3`), with `pr-9` / `pl-9` keeping the text clear of them. Every dropdown hides the browser's arrow (`appearance-none`) and draws the same caret: `SelectBox` / `selectClass` + `SelectCaret` in the admin (`features/admin/components/fields`), `Select` on the public site; never a bare `<select>`. Checkboxes and radios are `size-4 accent-brand`.
- Shared UI components (`components/ui`): `Section`/`SectionTitle`, `State` (empty/error states), `Select`, `TagChip`, `Highlighted`, `GroupLogo`, `Pagination` (takes `href(n)`), `Button`/`buttonClass` (`primary` = the one main action, `secondary`, `danger` = outlined, for reject/take down; `size="sm"` in table rows), `DataTable` (admin record lists), `Toaster`/`toast()`/`withToast()` (confirmation toasts, bottom-right), `MediaViewer` (fullscreen image/video viewer with zoom; used by the public post and the admin review screen).
- Status colors (admin only): `danger`/`danger-soft` (destructive actions, errors), `warn`/`warn-soft` (unsaved edits).

## Tests

- Test files sit next to their source: `*.test.ts(x)`; for components, inside the component's own folder.
- `TZ` is pinned to `Asia/Ho_Chi_Minh` in `vitest.config.ts`.
- `src/test/setup.ts` auto-cleans up, unstubs globals and **resets Zustand stores** after each test.
- Component tests use `renderWithClient()` + `mockApi()`: `mockApi` routes `fetch` straight to the real route handlers, so one test covers both the UI and the API logic. Use `mockApiFailure(status)` to test error states.
- Route handlers have their own tests calling `GET(new NextRequest(url))` directly.
- Admin components are tested with the server actions mocked (`vi.mock("@/features/admin/actions")`) and fixtures from `src/test/admin-fixtures.ts`; `server/admin-api.test.ts` covers the admin client with a stubbed `fetch`.
- Tests always run on the mock (no `BACKEND_URL`). Use `@/server/mock/query` (synchronous) for fixtures; `@/server/posts` is async. `server/posts.test.ts` covers the backend client with a stubbed `fetch` and `vi.mock("next/cache")`.
