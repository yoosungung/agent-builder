/** Normalize FastAPI `detail` for user-facing display. */
export function formatApiErrorDetail(detail: unknown, fallback = "요청에 실패했습니다"): string {
  if (typeof detail === "string") {
    if (/controller processing|internal server/i.test(detail)) {
      return "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
    }
    return detail;
  }
  if (Array.isArray(detail)) {
    const parts = detail.map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        const o = item as { msg?: string; loc?: unknown[] };
        const loc = Array.isArray(o.loc)
          ? o.loc.filter((x) => x !== "body").join(".")
          : "";
        const msg = o.msg ?? JSON.stringify(item);
        return loc ? `${loc}: ${msg}` : msg;
      }
      return String(item);
    });
    return parts.join("; ") || fallback;
  }
  if (detail && typeof detail === "object") {
    const o = detail as { msg?: string; message?: string };
    return o.msg ?? o.message ?? JSON.stringify(detail);
  }
  if (detail == null) return fallback;
  return String(detail);
}

export function getCsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  const stateChanging = ["POST", "PUT", "DELETE", "PATCH"].includes(method);

  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (stateChanging) {
    headers["X-CSRF-Token"] = getCsrfToken();
  }
  if (!(init?.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const resp = await fetch(path, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers,
  });

  if (resp.status === 401 && !path.includes("/api/auth/login")) {
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  return resp;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await apiFetch(path, init);
  if (!resp.ok) {
    const body = (await resp.json().catch(() => ({}))) as { detail?: unknown };
    throw Object.assign(
      new Error(formatApiErrorDetail(body?.detail, `HTTP ${resp.status}`)),
      { status: resp.status, body },
    );
  }
  if (resp.status === 204 || resp.headers.get("content-length") === "0") {
    return undefined as T;
  }
  return resp.json() as Promise<T>;
}

export interface PageResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
