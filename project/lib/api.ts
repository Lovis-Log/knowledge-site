export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public accountStatus?: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

export const accountSessionChange = "lovismind:account-session-changed";

const sessionMutations = new Set([
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/reset-password",
  "/api/account/email",
  "/api/account/password",
  "/api/account/delete",
]);
async function responseJson(response: Response) {
  try {
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result))
      throw new Error("Invalid API response");
    return result as Record<string, unknown>;
  } catch {
    throw new ApiError(
      response.ok ? 502 : response.status,
      "SERVICE_UNAVAILABLE",
      "服务暂时不可用，请稍后重试 / Service temporarily unavailable; please try again later",
    );
  }
}
async function requestCsrf() {
  const response = await fetch("/api/auth/csrf", {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok)
    throw new ApiError(
      response.status,
      "SERVICE_UNAVAILABLE",
      "服务暂时不可用，请稍后重试 / Service temporarily unavailable; please try again later",
    );
  const { token } = await responseJson(response);
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
    throw new ApiError(
      502,
      "SERVICE_UNAVAILABLE",
      "服务暂时不可用，请刷新页面重试 / Service unavailable; refresh and try again",
    );
  return token;
}

let csrfToken: Promise<string> | undefined;
function getCsrf() {
  return csrfToken ??= requestCsrf().catch((error) => {
    csrfToken = undefined;
    throw error;
  });
}

export function primeCsrfToken(token: string) {
  if (/^[a-f0-9]{64}$/.test(token)) {
    csrfToken = Promise.resolve(token);
  }
}

// Deduplicate concurrent in-flight /api/auth/me checks (e.g. header + protected shell
// on tab resume) without caching settled responses across subsequent fail-closed checks.
let authMeInflight: Promise<unknown> | undefined;
let authMeInterceptor: (() => Promise<unknown> | null) | undefined;

export function registerAuthMeBootstrap(fn: () => Promise<unknown> | null) {
  authMeInterceptor = fn;
}

export function clearAuthMeCache() {
  authMeInflight = undefined;
  csrfToken = undefined;
}

async function send<T>(
  path: string,
  method: string,
  data: unknown,
  token?: string,
  keepalive = false,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) {
    headers["X-CSRF-Token"] = token;
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(path, {
    method,
    headers,
    credentials: "same-origin",
    cache: "no-store",
    keepalive,
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await responseJson(response);
  if (!response.ok && result.error_code === 1102)
    throw new ApiError(
      response.status,
      "RESOURCE_LIMITED",
      "服务器资源暂时不足，请稍后重试 / Server resource limit reached; please try again later",
    );
  if (!response.ok)
    throw new ApiError(
      response.status,
      typeof result.code === "string" ? result.code : "ERROR",
      typeof result.message === "string"
        ? result.message
        : "请求失败 / Request failed",
      typeof result.status === "string" ? result.status : undefined,
      response.headers.has("Retry-After") && Number.isFinite(Number(response.headers.get("Retry-After"))) && Number(response.headers.get("Retry-After")) > 0
        ? Math.ceil(Number(response.headers.get("Retry-After"))) : undefined,
    );
  if (method === "POST" && sessionMutations.has(path) && typeof window !== "undefined") {
    clearAuthMeCache();
    window.dispatchEvent(new Event("account:updated"));
    try {
      if (typeof BroadcastChannel === "undefined") {
        window.localStorage.setItem(accountSessionChange, crypto.randomUUID());
      } else {
        const channel = new BroadcastChannel(accountSessionChange);
        channel.postMessage(null);
        channel.close();
      }
    } catch { /* The account is also checked when a tab regains focus. */ }
  }
  return result as T;
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
  options?: { keepalive?: boolean },
): Promise<T> {
  if (method === "GET") {
    if (path === "/api/auth/me" && typeof window !== "undefined") {
      if (!authMeInflight) {
        const bootstrapped = authMeInterceptor?.();
        const request = (bootstrapped
          ? bootstrapped.catch(() => send<T>(path, method, data))
          : send<T>(path, method, data)
        ).finally(() => {
          if (authMeInflight === request) authMeInflight = undefined;
        });
        authMeInflight = request;
      }
      return authMeInflight as Promise<T>;
    }
    return send<T>(path, method, data);
  }
  const token = getCsrf();
  try {
    return await send<T>(path, method, data, await token, options?.keepalive);
  } catch (error) {
    // Only retry a request rejected before the server ran the mutation.
    if (!(error instanceof ApiError) || error.code !== "CSRF_FAILED") throw error;
    if (csrfToken === token) csrfToken = undefined;
    return send<T>(path, method, data, await getCsrf(), options?.keepalive);
  }
}
export function safeNext(value: string | null) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u0020\u007f]/.test(value)
  )
    return "/library/";
  const url = new URL(value, window.location.origin);
  return url.origin === window.location.origin &&
    !url.pathname.startsWith("//") &&
    !/^\/(?:login|register|reset-password)\/?$/.test(url.pathname)
    ? url.pathname + url.search + url.hash
    : "/library/";
}
