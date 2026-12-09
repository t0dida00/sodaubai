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
});
