// lib/api.ts

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

function getTokenClient() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const finalPath = path.startsWith("/") ? path : `/${path}`;

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body && !(options.body instanceof FormData)) {
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  }

  const token = getTokenClient();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${finalPath}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch (e: any) {
    // ✅ network/CORS/DNS
    throw new Error(`Network error calling ${API_BASE}${finalPath}: ${e?.message || e}`);
  }

  const text = await res.text(); // read once
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text || null;
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && (data.detail || data.message)) ||
      (typeof data === "string" && data) ||
      `API error (${res.status})`;

    throw new Error(`${msg} | ${res.status} ${res.statusText} | ${API_BASE}${finalPath}`);
  }

  return data as T;
}
