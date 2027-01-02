import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import LoginPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useCurrentUser: () => ({ authenticated: false, loading: false }),
}));

afterEach(() => {
  window.history.replaceState(null, "", "/");
  sessionStorage.removeItem("hrm_session_expired");
});

it.each(["query parameter", "session storage", "no expiry flag"])(
  "hydrates the login page with %s",
  (source) => {
    window.history.replaceState(null, "", source === "query parameter" ? "/login?expired=1" : "/login");
    if (source === "session storage") {
      sessionStorage.setItem("hrm_session_expired", "1");
    }

    const container = document.createElement("div");
    vi.stubGlobal("window", undefined);
    try {
      container.innerHTML = renderToString(<LoginPage />);
    } finally {
      vi.unstubAllGlobals();
    }
    document.body.appendChild(container);

    const onRecoverableError = vi.fn();
    render(<LoginPage />, { container, hydrate: true, onRecoverableError });

    expect(onRecoverableError).not.toHaveBeenCalled();
    if (source === "no expiry flag") {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    } else {
      expect(screen.getByRole("alert")).toHaveTextContent("Phiên làm việc đã hết hạn");
    }
    expect(sessionStorage.getItem("hrm_session_expired")).toBeNull();
  },
);
