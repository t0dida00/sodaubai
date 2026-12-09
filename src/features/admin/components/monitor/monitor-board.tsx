import { MONITOR_TABS } from "@/lib/constants";
import { AdminPage } from "../admin-page";
import { LogPanel, type TraceSource } from "./log-trace";
import { SectionSpy } from "./section-spy";

/**
 * The Monitor: its four logs on one page, each in a section whose id is its tab (the sidebar's tree jumps there with
 * /admin/monitor#<tab>, and the hash follows the section being read as the page scrolls). Each log loads itself
 * through server actions, so the page has nothing to wait for.
 */
const MONITOR_SECTIONS = MONITOR_TABS.map((t) => t.value);

export function MonitorBoard() {
  return (
    <AdminPage title="Monitor" description="The crawls and every action of the editors and of the system, newest first.">
      <SectionSpy ids={MONITOR_SECTIONS} />
      {MONITOR_TABS.map((tab) => {
        const source: TraceSource = tab.value === "crawl" ? { kind: "crawl" } : { kind: "activity", category: tab.value };
        return (
          <section key={tab.value} id={tab.value} aria-labelledby={`${tab.value}-title`} className="mt-8 scroll-mt-6">
            <h2 id={`${tab.value}-title`} className="text-[18px] font-bold text-ink">
              {tab.label}
            </h2>
            <p className="mt-1 mb-3 max-w-[70ch] text-sm text-muted">{tab.description}</p>
            <LogPanel source={source} title={tab.label} />
          </section>
        );
      })}
    </AdminPage>
  );
}
