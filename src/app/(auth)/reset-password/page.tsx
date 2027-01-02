"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { apiPost } from "@/lib/api";

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    const data = new FormData(event.currentTarget);
    if (!token || data.get("password") !== data.get("confirm")) {
      setError(token ? "Hai mật khẩu chưa khớp." : "Liên kết đặt lại mật khẩu không hợp lệ.");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      await apiPost("/api/auth/complete-password-reset", { token, newPassword: data.get("password") });
      window.history.replaceState(null, "", window.location.pathname);
      setStatus("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đặt lại mật khẩu.");
      setStatus("idle");
    }
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-semibold">Đặt lại mật khẩu</h1>
      {status === "done" ? <p role="status">Đã đặt lại mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.</p> : (
        <form onSubmit={submit} className="grid gap-4">
          <label>Mật khẩu mới<input className="block w-full rounded border p-2" name="password" type="password" autoComplete="new-password" minLength={6} required /></label>
          <label>Nhập lại mật khẩu<input className="block w-full rounded border p-2" name="confirm" type="password" autoComplete="new-password" minLength={6} required /></label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="rounded border p-2" disabled={status === "sending"}>Đặt lại mật khẩu</button>
        </form>
      )}
      <Link className="mt-4 inline-block underline" href="/login">Về trang đăng nhập</Link>
    </main>
  );
}
