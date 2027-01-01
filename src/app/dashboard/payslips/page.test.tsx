import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PayslipsPage from "./page";
import type { Payslip } from "@/types";
const { apiGet, apiPost, apiPut, currentUser } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), currentUser: { role: "admin", branchId: "branch", name: "Admin" } }));
vi.mock("@/lib/api", async original => ({ ...await original<typeof import("@/lib/api")>(), apiGet, apiPost, apiPut }));
vi.mock("@/context/AuthContext", () => ({ useCurrentUser: () => currentUser }));
vi.mock("@/components/ui/PageHeader", () => ({ default: () => null }));
vi.mock("@/features/payslips/PayslipExport", () => ({ default: () => null }));
vi.mock("@/features/payslips/PayslipList", () => ({ default: ({ payslips, onView }: { payslips: Payslip[]; onView: (p: Payslip) => void }) => payslips.map(p => <button key={p.id} onClick={() => onView(p)}>Chi tiết</button>) }));
const row = { id: "slip", branchId: "branch", employeeId: "employee", month: "11-2026", baseSalary: "1000000", bonus: "0", totalPenalty: "0", netSalary: "1000000", status: "pending_confirmation", workedShifts: 1 };
beforeEach(() => {
  localStorage.clear();
  currentUser.role = "admin";
  apiPost.mockReset().mockResolvedValue({});
  apiGet.mockReset().mockImplementation(async (path: string) => path === "/api/payroll/payslips" ? [row] : path === "/api/payroll/payslips/slip" ? { ...row, bonus: "500000", netSalary: "1500000", adjustmentReason: "Điều chỉnh mới" } : path === "/api/employees" ? [{ id: "employee", name: "Nhân viên A" }] : []);
});
it("opens the editor with fresh payslip amounts from the ID endpoint", async () => {
  render(<PayslipsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
  expect(await screen.findByDisplayValue("500000")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Điều chỉnh mới")).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/payroll/payslips/slip");
});
it("opens a now-confirmed payslip read-only instead of editing stale data", async () => {
  apiGet.mockImplementation(async (path: string) => path === "/api/payroll/payslips" ? [row] : path === "/api/payroll/payslips/slip" ? { ...row, status: "confirmed" } : path === "/api/employees" ? [{ id: "employee", name: "Nhân viên A" }] : []);
  render(<PayslipsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
  expect(await screen.findByText("PHIẾU LƯƠNG NHÂN VIÊN")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument();
});

it("confirms a payslip with POST confirm", async () => {
  render(<PayslipsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
  fireEvent.click(await screen.findByRole("button", { name: "Chốt phiếu lương" }));
  fireEvent.click(await screen.findByRole("button", { name: "Xác nhận chốt" }));
  await waitFor(() => expect(apiPost).toHaveBeenCalledWith("/api/payroll/payslips/slip/confirm", {}));
});


it("saves a bonus when the penalty field is blank and reopens with the saved values", async () => {
  let saved = { ...row, adjustmentReason: "" };
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/payroll/payslips" ? [saved] :
    path === "/api/payroll/payslips/slip" ? saved : []
  );
  apiPut.mockImplementation(async (_path, payload) => {
    saved = { ...saved, bonus: String(payload.bonus), netSalary: "1500000", adjustmentReason: payload.adjustmentReason };
    return saved;
  });
  render(<PayslipsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
  fireEvent.change(await screen.findByPlaceholderText(/Nhập số tiền thưởng/), { target: { value: "500000" } });
  fireEvent.change(screen.getByPlaceholderText(/Thưởng vượt KPIs/), { target: { value: "Thưởng hiệu suất" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument());
  expect(apiPut).toHaveBeenCalledWith("/api/payroll/payslips/slip", { bonus: 500000, adjustmentReason: "Thưởng hiệu suất" });
  fireEvent.click(screen.getByRole("button", { name: "Chi tiết" }));
  expect(await screen.findByDisplayValue("500000")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Thưởng hiệu suất")).toBeInTheDocument();
});

it("allows the admin to reopen a confirmed unpaid payslip and edit it", async () => {
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/payroll/payslips" ? [row] :
    path === "/api/payroll/payslips/slip" ? { ...row, status: "confirmed", payoutId: null } : []
  );
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  try {
    apiPost.mockResolvedValue(row);
    render(<PayslipsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hủy chốt" }));
    expect(await screen.findByRole("button", { name: "Lưu thay đổi" })).toBeInTheDocument();
    expect(apiPost).toHaveBeenCalledWith("/api/payroll/payslips/slip/reopen", {});
  } finally {
    confirm.mockRestore();
  }
});

it.each([
  ["pending_confirmation", "Chưa chốt"],
  ["confirmed", "Đã chốt"],
  ["paid", "Đã thanh toán"],
])("shows the saved %s payslip to a manager without edit actions", async (status, label) => {
  currentUser.role = "manager";
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/payroll/payslips" ? [row] :
    path === "/api/payroll/payslips/slip" ? { ...row, status, workedShifts: 3, workedHours: "12.5" } :
    path === "/api/employees" ? [{ id: "employee", name: "Nhân viên A" }] : []
  );
  render(<PayslipsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Chi tiết" }));
  expect(await screen.findByText(label)).toBeInTheDocument();
  expect(screen.getByText("3 ca")).toBeInTheDocument();
  expect(screen.getByText("12,5 giờ")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Lưu thay đổi|Chốt phiếu lương|Hủy chốt/ })).not.toBeInTheDocument();
  expect(apiPost).not.toHaveBeenCalled();
});
