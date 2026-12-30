import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Department, Employee } from "@/types";
import EmployeeSection from "./EmployeeList";

it("shows branch employees when the saved department is no longer available", () => {
  localStorage.setItem("hrm_employees_dept_filter", JSON.stringify("old-department"));
  const department: Department = {
    id: "department", name: "Kế toán", departmentCode: "KT", manager: "", status: "hoạt động",
  };
  const employee: Employee = {
    id: "employee", name: "Nhân viên A", email: "", phone: "",
    branchId: "da-nang", departmentId: department.id, department: department.name,
    role: "Kế toán", status: "đang làm",
  };
  const otherEmployee = { ...employee, id: "other", name: "Nhân viên B", branchId: "ha-noi" };

  render(<EmployeeSection
    employees={[employee, otherEmployee]}
    departments={[department]}
    isManager
    managerBranch="da-nang"
  />);

  expect(screen.getByRole("combobox")).toHaveValue("all");
  expect(screen.getByText(employee.name)).toBeInTheDocument();
  expect(screen.queryByText(otherEmployee.name)).not.toBeInTheDocument();
});
