import type { BackendShift, WorkShift } from "./types";

/** Work quyết định vi phạm theo cấu hình chi nhánh. completed chỉ biểu thị đủ hai lượt. */
export function attendanceStatus({ attendance, attendanceState }: BackendShift): WorkShift["status"] {
  if (attendanceState === "missed_checkout") return "Thiếu giờ ra";
  if (attendanceState === "missed_checkin") return "Quên chấm công";
  if (!attendance?.checkIn) return "Chưa chấm công";
  if (!attendance.checkOut) return "Đang trong ca";
  if (new Date(attendance.checkOut) <= new Date(attendance.checkIn)) return "Cần đối soát";
  switch (attendance.status) {
    case "late_early_leave": return "Trễ và về sớm";
    case "late": return "Trễ";
    case "early_leave": return "Về sớm";
    case "present": return "Đúng giờ";
    default: return "Cần đối soát";
  }
}
