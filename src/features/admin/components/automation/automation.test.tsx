import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { automation } from "@/test/admin-fixtures";
import { AutomationView } from "./automation";

describe("AutomationView", () => {
  it("shows the switches, the model, the last 24 hours per step, workers and runs", () => {
    render(<AutomationView data={automation()} />);
    expect(screen.getByText("On")).toBeInTheDocument();
    expect(screen.getByText("Crawling")).toBeInTheDocument();
    expect(screen.getByText("No model chosen")).toBeInTheDocument();

    const crawl = screen.getByText("Crawl", { selector: "dt" }).parentElement as HTMLElement;
    expect(crawl).toHaveTextContent("23posts crawled");
    expect(crawl).toHaveTextContent("2 succeeded");
    expect(crawl).toHaveTextContent("1 failed");

    expect(screen.getByText("crawler-1")).toBeInTheDocument();
    expect(screen.getByText("Offline")).toBeInTheDocument();
    expect(screen.getByText("Hóng biến Hà Nội · Bot Hà Nội")).toBeInTheDocument();
    expect(screen.getByText("Facebook yêu cầu xác minh tài khoản")).toHaveClass("text-danger");
  });

  it("says when automation is off", () => {
    render(<AutomationView data={automation({ enabled: false, runs: [], workers: [] })} />);
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.getByText("Crawling stopped")).toBeInTheDocument();
    expect(screen.getByText("No worker has reported yet.")).toBeInTheDocument();
    expect(screen.getByText("No runs yet")).toBeInTheDocument();
  });
});
