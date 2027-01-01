import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { toHHmm } from "@/lib/utils";
import { attendanceStatus } from "./attendanceStatus";
import StaffShiftDetailModal from "./ShiftDetail";

const base = { id: "shift", employeeId: "employee", templateId: "template", attendanceState: "completed" };
const checkIn = "2026-01-11T00:01:00Z";
const checkOut = "2026-01-11T04:01:00Z";

describe("shift attendance", () => {
  it("shows both violations even when both punches are present (UC02-T12)", () => {
    expect(toHHmm(checkIn)).toBe("07:01");
    expect(toHHmm(new Date(checkOut))).toBe("11:01");
    expect(toHHmm("07:01")).toBe("07:01");
    expect(attendanceStatus({ ...base, attendance: { checkIn, checkOut, status: "late_early_leave" } })).toBe("Trễ và về sớm");
  });

  it("flags equal timestamps in legacy attendance records for review", () => {
    expect(attendanceStatus({ ...base, attendance: { checkIn, checkOut: checkIn, status: "present" } })).toBe("Cần đối soát");
  });

  it("keeps a missing check-out visible when a past shift has ended", () => {
    const status = attendanceStatus({ ...base, attendanceState: "missed_checkout", attendance: { checkIn, status: "present" } });
    render(<StaffShiftDetailModal
      open onClose={vi.fn()} onCheckIn={vi.fn()} onCancelShift={vi.fn()} onSupplement={vi.fn()}
      day={{ name: "Chủ nhật", fullDate: "11/01/2026", isToday: false }}
      shift={{ id: "morning", timeRange: "07:00 - 12:00", iconType: "morning", shiftName: "Ca sáng", status: "completed", staffList: [] }}
      staff={{
        id: "shift", name: "Nhân viên X", role: "Nhân viên", branch: "Hà Nội", phone: "", avatarLetter: "X",
        checkInTime: "07:01", checkInStatus: "checked_in", attendanceStatus: status,
      }}
    />);
    expect(screen.getByText("Thiếu giờ ra")).toBeInTheDocument();
    expect(screen.getByText("Giờ check-out").parentElement).toHaveTextContent("—");
  });
});
