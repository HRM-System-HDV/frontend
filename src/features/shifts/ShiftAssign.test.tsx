import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { Employee } from "@/types";
import AssignShiftModal from "./ShiftAssign";

vi.mock("@/lib/api", () => ({ apiGet: vi.fn().mockResolvedValue([]) }));

it("finds active employees by an unaccented name and selects the result by ID", async () => {
  const onEmployeeChange = vi.fn();
  const employees = [
    { id: "nam", name: "Đỗ Hoàng Nam", status: "đang làm" },
    { id: "ha", name: "Bùi Thanh Hà", status: "đang làm" },
    { id: "former", name: "Đỗ Hoàng Nhật", status: "nghỉ việc" },
  ] as Employee[];

  await act(async () => {
    render(<AssignShiftModal
    open onClose={vi.fn()} templates={[]} employee="" branch="branch"
    date="01/01/2027" templateId="shift" isManager employees={employees}
    onEmployeeChange={onEmployeeChange} onBranchChange={vi.fn()} onSave={vi.fn()}
    />);
  });

  const input = screen.getByRole("combobox", { name: "Nhân viên" });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "do hoang" } });
  expect(screen.getAllByRole("option")).toHaveLength(1);
  expect(screen.getByRole("option", { name: "Đỗ Hoàng Nam" })).toBeInTheDocument();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onEmployeeChange).toHaveBeenCalledWith("nam");
});
