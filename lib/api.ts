/** Small JSON client for the app's own API routes. Errors carry the server's message. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Сервертэй холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error || "Алдаа гарлаа.", res.status);
  return data as T;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Алдаа гарлаа.");
