"use client";

import { useEffect, useId, useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { Field, Input, Select } from "@/components/ui/Form";
import { apiGet } from "@/lib/api";
import type { ShiftTemplate } from "@/features/shifts/types";
import type { Employee, Branch } from "@/types";

const searchText = (value: string) => value
  .toLowerCase()
  .normalize("NFD")
  .replace(/\p{Diacritic}/gu, "")
  .replace(/đ/g, "d")
  .trim();

interface Props {
  open: boolean;
  onClose: () => void;
  templates: ShiftTemplate[];
  employee: string;
  branch: string;
  date: string;
  templateId: string;
  isManager?: boolean;
  managerBranch?: string;
  isFilterLocked?: boolean;
  employees?: Employee[];
  onEmployeeChange: (v: string) => void;
  onBranchChange: (v: string) => void;
  onSave: () => void;
}

export default function AssignShiftModal({
  open,
  onClose,
  templates,
  employee,
  branch,
  date,
  templateId,
  isManager = false,
  managerBranch,
  isFilterLocked = false,
  employees: employeesProp,
  onEmployeeChange,
  onBranchChange,
  onSave,
}: Props) {
  const activeEmployees = (employeesProp ?? []).filter((emp) => emp.status === "đang làm");
  const selectedEmployee = activeEmployees.find((emp) => emp.id === employee);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const resultsId = useId();
  const matches = activeEmployees.filter((emp) => searchText(emp.name).includes(searchText(query)));
  const activeMatch = matches[Math.min(activeIndex, matches.length - 1)];

  const selectEmployee = (id: string) => {
    onEmployeeChange(id);
    setQuery("");
    setSearchOpen(false);
  };
  const [branches, setBranches] = useState<Branch[]>([]);
  // Khung ca khóa cứng theo ca được bấm trong lịch (không cho đổi trong modal).
  const activeTemplate = templates.find((t) => t.id === templateId);

  useEffect(() => {
    if (!open) return;
    apiGet<Branch[]>("/api/branches").then((d) => setBranches(d || [])).catch(() => {});
  }, [open]);

  // Chi nhánh bị khóa nếu là Manager hoặc khi bên ngoài đang filter một chi nhánh cụ thể (không phải "all")
  const isLocked = isManager || (isFilterLocked && Boolean(branch));
  const branchDisplay = isManager ? (managerBranch ?? branch) : branch;
  const branchName = (() => {
    const target = (branchDisplay || "");
    const matched = branches.find((b) => (b.id || "") === target);
    return matched ? matched.name : branchDisplay;
  })();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Phân công nhân viên vào ca"
      size="lg"
      footer={
        <>
          <Button variant="white" onClick={onClose}>Hủy</Button>
          <Button onClick={onSave} disabled={!selectedEmployee}>Phân công</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
        <Field label="Nhân viên" required>
          <div className="relative">
            <Input
              role="combobox"
              aria-label="Nhân viên"
              aria-required="true"
              aria-autocomplete="list"
              aria-expanded={searchOpen}
              aria-controls={searchOpen ? resultsId : undefined}
              aria-activedescendant={searchOpen && activeMatch ? `${resultsId}-${activeMatch.id}` : undefined}
              placeholder="Nhập tên để tìm nhân viên"
              value={searchOpen ? query : (selectedEmployee?.name ?? query)}
              onFocus={() => {
                setActiveIndex(0);
                setSearchOpen(true);
              }}
              onClick={() => setSearchOpen(true)}
              onBlur={() => setSearchOpen(false)}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
                setSearchOpen(true);
                if (employee) onEmployeeChange("");
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape" && searchOpen) {
                  event.stopPropagation();
                  setSearchOpen(false);
                } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setSearchOpen(true);
                  setActiveIndex((index) => !searchOpen ? 0 :
                    Math.max(0, Math.min(index + (event.key === "ArrowDown" ? 1 : -1), matches.length - 1)));
                } else if (event.key === "Enter" && searchOpen && activeMatch) {
                  event.preventDefault();
                  selectEmployee(activeMatch.id);
                }
              }}
            />
            {searchOpen && (
              <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                {!matches.length && <p role="status" className="px-3 py-2 text-sm text-gray-500">Không tìm thấy nhân viên</p>}
                <ul id={resultsId} role="listbox" aria-label="Kết quả tìm nhân viên">
                  {matches.map((emp) => (
                    <li
                      key={emp.id}
                      id={`${resultsId}-${emp.id}`}
                      role="option"
                      aria-selected={emp.id === employee}
                      className={`cursor-pointer px-3 py-2 text-sm hover:bg-gray-100 ${emp.id === activeMatch?.id ? "bg-gray-100" : ""}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectEmployee(emp.id)}
                    >
                      {emp.name}{emp.role?.trim() ? ` (${emp.role.trim()})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Field>
          {/* Manager ghim chi nhánh: branchId được trang cha lấy từ session khi mở modal, nên ẩn hẳn control */}
          {!isManager && (
            <Field label="Chi nhánh" required>
              {isLocked ? (
                <div className="px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm font-bold text-gray-800 flex items-center justify-between">
                  <span>{branchName || (branchDisplay ? `Chi nhánh ${branchDisplay}` : "—")}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-primary-50 text-primary border border-primary-200">
                    Đã khóa
                  </span>
                </div>
              ) : (
                <Select value={branch} onChange={(e) => onBranchChange(e.target.value)}>
                  <option value="" disabled>
                    — Chọn chi nhánh —
                  </option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.branchCode || b.id})
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        <Field label="Ngày làm việc" required>
          <div className="px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm font-bold text-gray-800">
            {date}
          </div>
        </Field>
        <Field label="Khung ca áp dụng" required>
          <div className="px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm font-bold text-gray-800">
            {activeTemplate ? `${activeTemplate.name} (${activeTemplate.startTime} - ${activeTemplate.endTime})` : "—"}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
