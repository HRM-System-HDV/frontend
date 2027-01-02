import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DepartmentModal from "./DepartmentForm";
import type { Department } from "@/types";
import { apiGet } from "@/lib/api";
import DepartmentList from "./DepartmentList";

vi.mock("@/lib/api", () => ({ apiGet: vi.fn().mockResolvedValue([]) }));

describe("DepartmentModal component", () => {
  it("lets the user select a manager when creating a department", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce([{ id: "available-employee", name: "Nhân viên chưa có phòng ban" }]);
    const onSave = vi.fn();
    render(<DepartmentModal open onClose={vi.fn()} department={null} onSave={onSave} />);

    const option = await screen.findByRole("option", { name: "Nhân viên chưa có phòng ban" });
    expect(apiGet).toHaveBeenCalledWith("/api/departments/manager-candidates");
    await waitFor(() => expect(option.parentElement).not.toBeDisabled());
    fireEvent.change(option.parentElement!, { target: { value: "available-employee" } });
    fireEvent.change(screen.getByPlaceholderText("Nhập tên phòng ban..."), { target: { value: "Vận hành" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo phòng ban" }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: "Vận hành", managerId: "available-employee" }));
  });

  it("uses department candidates across branches and saves the selected employee ID", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce([{ id: "outside-employee", name: "Nhân viên chi nhánh khác" }]);
    const onSave = vi.fn();
    render(<DepartmentModal open onClose={vi.fn()} department={{ id: "dept-1", name: "IT", manager: "", status: "hoạt động" }} onSave={onSave} />);
    await screen.findByRole("option", { name: "Nhân viên chi nhánh khác" });
    expect(apiGet).toHaveBeenCalledWith("/api/departments/dept-1/manager-candidates");
    const option = screen.getByRole("option", { name: "Nhân viên chi nhánh khác" });
    await waitFor(() => expect(option.parentElement).not.toBeDisabled());
    fireEvent.change(option.parentElement!, { target: { value: "outside-employee" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ managerId: "outside-employee" }));
  });

  it("displays the backend count and responsible person's name", () => {
    render(<DepartmentList departments={[{ id: "dept-1", name: "IT", manager: "Người phụ trách", staff: 7, status: "hoạt động" }]} onEdit={vi.fn()} />);
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Người phụ trách")).toBeInTheDocument();
  });
  it("shows departments without action controls in read-only mode", () => {
    render(<DepartmentList departments={[{ id: "dept-1", name: "IT", manager: "", status: "hoạt động" }]} />);
    expect(screen.getByText("IT")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chi tiết" })).not.toBeInTheDocument();
  });
  it("renders creation title when department is null", async () => {
    render(
      <DepartmentModal
        open={true}
        onClose={vi.fn()}
        department={null}
        onSave={vi.fn()}
      />
    );
    expect(screen.getByText("Thêm phòng ban mới")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).toBeEnabled());
  });

  it("renders edit title and populates fields when department is provided", async () => {
    const mockDept: Department = {
      id: "dept-1",
      name: "Phòng Công Nghệ",
      manager: "Trần Văn B",
      status: "hoạt động",
      staff: 8,
    };

    render(
      <DepartmentModal
        open={true}
        onClose={vi.fn()}
        department={mockDept}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByText("Cập nhật thông tin phòng ban")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Phòng Công Nghệ")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).not.toBeDisabled());
  });

  it("does not call onSave if name is empty", async () => {
    const onSave = vi.fn();
    render(
      <DepartmentModal
        open={true}
        onClose={vi.fn()}
        department={null}
        onSave={onSave}
      />
    );

    const createButton = screen.getByRole("button", { name: "Tạo phòng ban" });
    fireEvent.click(createButton);

    expect(onSave).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).toBeEnabled());
  });

  it("creates a department using its name and default values", async () => {
    const onSave = vi.fn();
    render(
      <DepartmentModal
        open={true}
        onClose={vi.fn()}
        department={null}
        onSave={onSave}
      />
    );

    const nameInput = screen.getByPlaceholderText(/Nhập tên phòng ban.../i);
    fireEvent.change(nameInput, { target: { value: "Phòng Truyền Thông" } });

    const createButton = screen.getByRole("button", { name: "Tạo phòng ban" });
    fireEvent.click(createButton);

    expect(onSave).toHaveBeenCalledWith({
      id: undefined,
      name: "Phòng Truyền Thông",
      managerId: null,
      status: "hoạt động",
    });
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).toBeEnabled());
  });
});
