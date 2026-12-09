import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable, type Column } from "./data-table";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [
  { key: "name", header: "Tên", cell: (r) => r.name },
  { key: "actions", header: <span className="sr-only">Thao tác</span>, cell: (r) => <button>Sửa {r.id}</button> },
];

describe("DataTable", () => {
  it("renders a labeled table with one row per record", () => {
    render(<DataTable label="Danh sách" columns={columns} rows={[{ id: 1, name: "A" }, { id: 2, name: "B" }]} rowKey={(r) => r.id} />);
    const table = screen.getByRole("table", { name: "Danh sách" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Tên", "Thao tác"]);
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByRole("button", { name: "Sửa 2" })).toBeInTheDocument();
  });

  it("puts the expanded content in a full-width row under its record", () => {
    render(
      <DataTable
        label="Danh sách"
        columns={columns}
        rows={[{ id: 1, name: "A" }, { id: 2, name: "B" }]}
        rowKey={(r) => r.id}
        expanded={(r) => r.id === 1 && <p>Form của A</p>}
      />,
    );
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(within(rows[2]).getByRole("cell")).toHaveAttribute("colspan", "2");
    expect(rows[2]).toHaveTextContent("Form của A");
  });

  it("shows the empty state instead of the table when there are no rows", () => {
    render(<DataTable label="Danh sách" columns={columns} rows={[]} rowKey={(r) => r.id} empty={<p>Chưa có gì</p>} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Chưa có gì")).toBeInTheDocument();
  });

  it("as cards, places each cell on the card and puts the rest under a More details accordion", () => {
    const cardColumns: Column<Row>[] = [
      { key: "name", header: "Tên", card: "title", cell: (r) => r.name },
      { key: "place", header: "Nơi", card: "meta", cell: () => "Quận 7" },
      { key: "note", header: "Ghi chú", cell: () => "Chi tiết" },
      { key: "reason", header: "Lý do", card: "body", cell: () => "Vì sao" },
      { key: "n", header: "#", card: "none", cell: (_r, i) => i + 1 },
    ];
    render(<DataTable label="Danh sách" columns={cardColumns} rows={[{ id: 1, name: "An" }]} rowKey={(r) => r.id} minWidth={900} cards />);
    const table = screen.getByRole("table");
    // The minimum width only applies from md up, through a variable
    expect(table.style.getPropertyValue("--table-min-width")).toBe("900px");
    expect(table.style.minWidth).toBe("");
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells.slice(0, 5).map((c) => c.dataset.card)).toEqual(["title", "meta", "details", "body", "none"]);
    // A detail shows its header before the value
    expect(cells[2]).toHaveAttribute("data-label", "Ghi chú");
    expect(cells[2].className).toContain("group-has-[details[open]]/card:block");
    expect(screen.getByText("More details").tagName).toBe("SUMMARY");
  });

  it("is a plain table without cards", () => {
    render(<DataTable label="Danh sách" columns={columns} rows={[{ id: 1, name: "An" }]} rowKey={(r) => r.id} minWidth={900} />);
    expect(screen.getByRole("table").style.minWidth).toBe("900px");
    expect(screen.queryByText("More details")).not.toBeInTheDocument();
    expect(within(screen.getAllByRole("row")[1]).getAllByRole("cell")[0]).not.toHaveAttribute("data-card");
  });
});
