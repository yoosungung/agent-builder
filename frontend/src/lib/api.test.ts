import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { apiFetch, formatApiErrorDetail, getCsrfToken } from "./api";

describe("formatApiErrorDetail", () => {
  it("maps internal controller errors to friendly Korean", () => {
    expect(
      formatApiErrorDetail(
        "An unexpected internal server error occurred within the controller processing.",
      ),
    ).toMatch(/일시적인 오류/);
  });

  it("keeps plain string details", () => {
    expect(formatApiErrorDetail("잘못된 비밀번호")).toBe("잘못된 비밀번호");
  });
});

describe("getCsrfToken", () => {
  afterEach(() => {
    document.cookie = "csrf_token=; Max-Age=0; path=/";
  });

  it("reads csrf_token cookie", () => {
    document.cookie = "csrf_token=abc%20123; path=/";
    expect(getCsrfToken()).toBe("abc 123");
  });
});

describe("apiFetch CSRF", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    document.cookie = "csrf_token=test-csrf; path=/";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    document.cookie = "csrf_token=; Max-Age=0; path=/";
  });

  it("attaches X-CSRF-Token on POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    globalThis.fetch = fetchMock;

    await apiFetch("/api/me/chat/threads", {
      method: "POST",
      body: JSON.stringify({ agent_name: "demo" }),
    });

    expect(fetchMock).toHaveBeenCalled();
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers["X-CSRF-Token"]).toBe("test-csrf");
    expect(init.credentials).toBe("include");
  });

  it("does not attach CSRF on GET", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    globalThis.fetch = fetchMock;

    await apiFetch("/api/me");

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers["X-CSRF-Token"]).toBeUndefined();
  });
});
