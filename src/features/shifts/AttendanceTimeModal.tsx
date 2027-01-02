"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { toAttendanceInput } from "@/lib/utils";

export interface AttendanceTimePayload {
  /** ISO có múi giờ — `time.timestamp()` của work-service từ chối chuỗi không có Z/+07:00. */
  checkIn: string;
  checkOut: string;
  penaltyNote?: string;
}

interface Props {
  open: boolean;
  /** "Nguyễn Văn A · 14/11/2026 · 07:00-15:00" — ca đang được sửa giờ. */
  shiftLabel: string;
  initialCheckIn?: string | null;
  initialCheckOut?: string | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: AttendanceTimePayload) => void | Promise<void>;
}

/**
 * PUT /api/attendance/:shiftId bắt buộc đủ cả giờ vào lẫn giờ ra
 * (WorkService.saveAttendance), nên quản trị viên nhập cả hai mốc trong cùng
 * một lần lưu thay vì bấm từng nút như luồng của nhân viên trên Mobile.
 */
export default function AttendanceTimeModal({
  open,
  shiftLabel,
  initialCheckIn,
  initialCheckOut,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const [checkIn, setCheckIn] = useState(() => toAttendanceInput(initialCheckIn));
  const [checkOut, setCheckOut] = useState(() => toAttendanceInput(initialCheckOut));
  const [penaltyNote, setPenaltyNote] = useState("");

  const handleSubmit = () => {
    if (!checkIn || !checkOut) return;
    const payload: AttendanceTimePayload = {
      checkIn: new Date(`${checkIn}+07:00`).toISOString(),
      checkOut: new Date(`${checkOut}+07:00`).toISOString(),
    };
    if (penaltyNote.trim()) payload.penaltyNote = penaltyNote.trim();
    onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cập nhật giờ chấm công của ca"
      size="md"
      footer={
        <>
          <Button variant="white" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button onClick={handleSubmit} disabled={saving || !checkIn || !checkOut}>
            {saving ? "Đang lưu..." : "Lưu giờ chấm công"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-600">{shiftLabel} · Giờ Việt Nam (UTC+7)</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giờ vào" required>
            <Input type="datetime-local" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} disabled={saving} />
          </Field>
          <Field label="Giờ ra" required>
            <Input type="datetime-local" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} disabled={saving} />
          </Field>
        </div>
        {checkIn && checkIn === checkOut && (
          <p role="alert" className="text-sm text-amber-800">
            Giờ vào và giờ ra trùng nhau. Ca này cần đối soát và sẽ được loại khỏi công, lương và tiền phạt đến khi sửa giờ.
          </p>
        )}
        <Field label="Ghi chú xử phạt (tùy chọn)">
          <Input value={penaltyNote} onChange={(e) => setPenaltyNote(e.target.value)} disabled={saving} placeholder="VD: Nhân viên quên chốt ra, có xác nhận của quản lý" />
        </Field>
      </div>
    </Modal>
  );
}
